import {localPreview} from './preview.js?v=19';
import {publicEndpoint,endpointOrigin,embedCode,checkService,supportsRegionCodes,supportsImageToggle,supportsTwoDayForecast,supportsForecastLayout} from './service.js?v=3';
import {language,t,matches,translatePage} from './i18n.js?v=10';
import {countryCodes,coordinates,coordinateLabel,displayName,searchPlaces,widgetURL} from './location.js?v=5';
import {loadKoreanRegions,regionName,searchKoreanRegions,nearestKoreanRegion} from './regions.js';
const el=id=>document.getElementById(id);
const settingsTabs=el('settings-tabs');
const tabs=[...settingsTabs.querySelectorAll('[role="tab"]')];
const tabsAbove=matchMedia('(max-width: 900px)');
const setTabOrientation=()=>settingsTabs.setAttribute('aria-orientation',tabsAbove.matches?'horizontal':'vertical');
setTabOrientation();
tabsAbove.addEventListener('change',setTabOrientation);
function showSettingsTab(active){
  for(const tab of tabs){
    const selected=tab===active;
    tab.setAttribute('aria-selected',String(selected));
    tab.tabIndex=selected?0:-1;
    el(tab.getAttribute('aria-controls')).hidden=!selected;
  }
  if(active.id==='tab-basic'&&map&&!el('map-panel').hidden)requestAnimationFrame(()=>map.invalidateSize());
}
for(const tab of tabs)tab.addEventListener('click',()=>showSettingsTab(tab));
settingsTabs.addEventListener('keydown',event=>{
  const index=tabs.indexOf(event.target);
  if(index<0)return;
  const previous=tabsAbove.matches?'ArrowLeft':'ArrowUp';
  const next=tabsAbove.matches?'ArrowRight':'ArrowDown';
  let target;
  if(event.key===previous)target=tabs[(index+tabs.length-1)%tabs.length];
  else if(event.key===next)target=tabs[(index+1)%tabs.length];
  else if(event.key==='Home')target=tabs[0];
  else if(event.key==='End')target=tabs.at(-1);
  else return;
  event.preventDefault();
  showSettingsTab(target);
  target.focus();
});
const widgetStyle=()=>el('style').querySelector('input:checked').value;
const fields=['lat','lon','name','showName','lang','unit','theme','animated','images','eclipse','layout','days','hours','bg','fg','accent'];
const checkValues=name=>[...document.querySelectorAll('input[name="'+name+'"]:checked')].map(input=>input.value).join(',')||'none';
const setChecks=(name,values)=>{for(const input of document.querySelectorAll('input[name="'+name+'"]'))input.checked=values.includes(input.value);};
const presets={compact:[0,0,['details']],standard:[2,6,['details','daily','metrics','hourly']],extended:[2,24,['details','daily','metrics','hourly']]};
function applyPreset(){const [days,hours,sections]=presets[el('layout').value];el('days').value=String(days);el('hours').value=String(hours);setChecks('sections',sections);}
function syncControls(){
  const style=widgetStyle(),images=el('images').value==='true';
  el('custom-colors').hidden=el('theme').value!=='custom';
  el('style').disabled=!images;
  el('eclipse').disabled=!images||style==='classic';
  el('animated').disabled=!images;
  el('motion-controls').disabled=!images||el('animated').value!=='true';
}
function designValues(){
  const values={...Object.fromEntries(fields.map(key=>[key,el(key).value])),style:widgetStyle(),sections:checkValues('sections'),motion:checkValues('motion')};
  if(selectedKr){
    const p=coordinates(selectedKr.lat,selectedKr.lon);
    if(Number(values.lat)===p.lat&&Number(values.lon)===p.lon)values.region=selectedKr.code;
  }
  return values;
}
let defaultLocation=true;
let selectedKr=null,krRows=[],locationEpoch=0,regionCodes=false,imageToggle=false,twoDayForecast=false,forecastLayout=false;
const nameMode=()=>el('kr-name-mode').value;
const genericName=()=>({en:'Selected region',ko:'선택한 지역',ja:'選択した地域'}[el('lang').value]||'Selected region');

let results=[],request=null,map=null,marker=null,mapLoading=null,previewTimer=null,lastSource='',previewRevision=0,serviceRevision=0,previewObjectURL=null;
let initialServiceCheck;
let configured='';try{configured=endpointOrigin(publicEndpoint);}catch{console.warn('Invalid public service origin; using self-hosted mode.');}
const endpoint=()=>configured||el('endpoint').value.trim();
el('ui-lang').value=language;
el('ui-lang').addEventListener('change',()=>{const url=new URL(location.href);url.searchParams.set('ui',el('ui-lang').value);location.href=url.href;});
el('worker-options').hidden=!!configured;
el('endpoint').value=configured;
el('service-mode').textContent=configured?'Public service configured':'Self-hosted mode';
translatePage();
settingsTabs.setAttribute('aria-label',t('Widget settings'));
el('preview').alt=t('Weather for the selected location');
const names=new Intl.DisplayNames([language],{type:'region'});
for(const [code,name] of countryCodes.map(code=>[code,names.of(code)]).sort((a,b)=>a[1].localeCompare(b[1]))) {
  const option=document.createElement('option');option.value=code;option.textContent=name+' ('+code+')';el('country').append(option);
}
function renderSelection(label,context=''){
  el('location-kind').textContent=t(defaultLocation?'Default example':'Selected location');
  el('location-name').textContent=label;
  el('location-context').textContent=context;
  el('location-context').hidden=!context;
}
function updateEmbed(source=''){
  lastSource=source;
  el('output').value=source?embedCode(source,el('format').value):'';
  for(const id of ['copy','copy-format'])el(id).disabled=!source;
}
function hideWeather(){
  el('preview-stage').hidden=true;
  el('preview').removeAttribute('src');
  if(previewObjectURL){URL.revokeObjectURL(previewObjectURL);previewObjectURL=null;}
}
function invalidate(){
  clearTimeout(previewTimer);previewRevision++;updateEmbed();
  el('retry-weather').hidden=true;
  el('status').textContent='';
  el('preview-note').textContent=t('Loading weather data…');
  previewTimer=setTimeout(generate,configured?900:350);
}
function updateMarker(point,zoom=false){
  if(!map)return;
  marker.setLatLng([Math.max(-85,Math.min(85,point.lat)),point.lon]);
  if(zoom)map.setView(marker.getLatLng(),Math.max(map.getZoom(),9));
}
function selectLocation(point,name,context='',zoom=true,isDefault=false){
  locationEpoch++;
  const p=coordinates(point.lat,point.lon);
  selectedKr=point.region??null;
  el('kr-name-mode').disabled=!selectedKr;
  el('lat').value=p.lat;el('lon').value=p.lon;
  const label=displayName(selectedKr?regionName(selectedKr,nameMode()):name)||genericName();
  el('name').value=label;
  defaultLocation=isDefault;
  renderSelection(label,context);
  updateMarker(p,zoom);hideWeather();invalidate();
  for(const button of el('places').querySelectorAll('button'))button.setAttribute('aria-pressed',String(button.dataset.point===coordinateLabel(p)));
}
async function choosePoint(point,context,zoom=true){
  selectLocation(point,genericName(),context,zoom);
  const rev=locationEpoch;
  const country=el('country').value;
  let near=null;
  if(!country||country==='KR')try{
    krRows=await loadKoreanRegions();
    near=nearestKoreanRegion(krRows,point);
  }catch{/* A manually chosen region remains usable without the catalog. */}
  if(rev===locationEpoch&&near)selectLocation({...point,region:near},regionName(near,nameMode()),t('Nearby representative region — confirm the name'),false);
}
function populate(select,items,placeholder){
  select.replaceChildren();
  const empty=document.createElement('option');empty.value='';empty.textContent=t(placeholder);select.append(empty);
  for(const [value,label] of items){const option=document.createElement('option');option.value=value;option.textContent=label;select.append(option);}
  select.disabled=items.length===0;
}
const unique=items=>[...new Set(items.filter(Boolean))].sort((a,b)=>a.localeCompare(b,'ko')).map(v=>[v,v.replace(/^(.+?시)(.+구)$/u,'$1 $2')]);
function updateDistricts(){
  const p=el('kr-province').value;
  populate(el('kr-district'),p?unique(krRows.filter(r=>r.province===p).map(r=>r.district)):[],'Entire province');
  updateTowns();
}
function updateTowns(){
  const p=el('kr-province').value,d=el('kr-district').value;
  const rows=d?krRows.filter(r=>r.province===p&&r.district===d&&r.town):[];
  populate(el('kr-town'),rows.map(r=>[r.code,r.town]),'Entire city, county or district');
}
function chooseHierarchy(){
  const p=el('kr-province').value,d=el('kr-district').value,code=el('kr-town').value;
  const row=code?krRows.find(r=>r.code===code):krRows.find(r=>r.province===p&&r.district===d&&!r.town);
  if(row)selectLocation({...row,region:row},regionName(row,nameMode()));
}
async function showKoreanPicker(){
  if(!el('regional-options').open)return;
  el('kr-status').textContent=t('Loading Korean regions…');
  try{
    krRows=await loadKoreanRegions();
    if(!el('regional-options').open)return;
    populate(el('kr-province'),unique(krRows.map(r=>r.province)),'Select a province or metropolitan city');
    if(selectedKr){el('kr-province').value=selectedKr.province;updateDistricts();el('kr-district').value=selectedKr.district;updateTowns();if(selectedKr.town)el('kr-town').value=selectedKr.code;}
    else updateDistricts();
    el('kr-status').textContent=t('Choose a region using the KMA administrative catalog.');
  }catch{el('kr-status').textContent=t('Korean region catalog unavailable. Search or choose on the map instead.');}
}
el('regional-options').addEventListener('toggle',showKoreanPicker);
el('kr-province').addEventListener('change',()=>{updateDistricts();chooseHierarchy();});
el('kr-district').addEventListener('change',()=>{updateTowns();chooseHierarchy();});
el('kr-town').addEventListener('change',chooseHierarchy);
el('kr-name-mode').addEventListener('change',()=>{
  if(!selectedKr)return;
  const label=displayName(regionName(selectedKr,nameMode()));
  el('name').value=label;renderSelection(label);invalidate();
});
function renderResults(){
  const area=el('area').value.trim().toLocaleLowerCase();
  const list=results.filter(p=>!area||(p.name+' '+p.context).toLocaleLowerCase().includes(area));
  el('places').replaceChildren();
  for(const p of list){
    const button=document.createElement('button');button.type='button';button.className='place';button.dataset.point=coordinateLabel(coordinates(p.lat,p.lon));button.setAttribute('aria-pressed','false');
    const title=document.createElement('strong');title.textContent=p.name;
    const details=document.createElement('small');details.textContent=[p.context,p.timezone].filter(Boolean).join(' · ');
    button.append(title,details);button.addEventListener('click',()=>selectLocation(p,p.name,p.context));el('places').append(button);
  }
  el('search-status').textContent=list.length?matches(list.length):t('No matching locations. Try another spelling, country or area.');
}
el('location-search').addEventListener('submit',async event=>{
  event.preventDefault();request?.abort();const controller=new AbortController();request=controller;
  results=[];el('places').replaceChildren();el('results').hidden=true;el('area').value='';
  el('search-status').textContent=t('Searching…');el('search-button').setAttribute('aria-busy','true');
  try{
    const query=el('query').value,country=el('country').value;
    let found=null;
    if(country==='KR'||(!country&&/[\uac00-\ud7a3]/u.test(query))){
      try{
        krRows=await loadKoreanRegions();
        const local=searchKoreanRegions(krRows,query,nameMode());
        if(local.length||(country==='KR'&&/[\uac00-\ud7a3]/u.test(query)))found=local;
      }catch{/* Use the existing search provider if the catalog is not available. */}
    }
    if(request!==controller)return;
    if(found===null)found=await searchPlaces(query,country,el('lang').value,fetch,controller.signal);
    if(request!==controller)return;
    results=found;el('results').hidden=!results.length;renderResults();
  }catch(error){if(request===controller&&!controller.signal.aborted)el('search-status').textContent=error.name==='TimeoutError'?t('Location search timed out. Try again.'):t(error.message);}
  finally{if(request===controller){request=null;el('search-button').removeAttribute('aria-busy');}}
});
function clearSearch(){
  request?.abort();
  request=null;
  results=[];
  el('places').replaceChildren();
  el('results').hidden=true;
  el('area').value='';
  el('search-status').textContent='';
  el('search-button').removeAttribute('aria-busy');
}
for(const id of ['query','country','lang'])el(id).addEventListener('input',clearSearch);

const defaultPlaceName=()=>({ko:'서울시 서초구',ja:'ソウル市 瑞草区'}[el('lang').value]??el('name').defaultValue);
el('reset-location').addEventListener('click',()=>{
  clearSearch();
  el('location-search').reset();
  el('kr-province').value='';
  updateDistricts();
  el('kr-name-mode').value='standard';
  const point=coordinates(el('lat').defaultValue,el('lon').defaultValue);
  selectLocation(point,defaultPlaceName(),'',false,true);
  if(map)map.setView(marker.getLatLng(),9);
});
el('area').addEventListener('input',renderResults);
function loadLeaflet(){
  if(mapLoading)return mapLoading;
  mapLoading=new Promise((resolve,reject)=>{
    const css=document.createElement('link');css.rel='stylesheet';css.href='https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';css.crossOrigin='anonymous';
    const script=document.createElement('script');script.src='https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';script.crossOrigin='anonymous';script.integrity='sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=';
    let ready=0;const fail=()=>{css.remove();script.remove();reject(Error('Map could not load. Search or enter coordinates instead.'));};
    const timer=setTimeout(fail,12000);
    const done=()=>{if(++ready===2){clearTimeout(timer);window.L?resolve(window.L):fail();}};
    css.onload=script.onload=done;css.onerror=script.onerror=()=>{clearTimeout(timer);fail();};document.head.append(css,script);
  }).catch(error=>{mapLoading=null;throw error;});
  return mapLoading;
}
el('open-map').addEventListener('click',async()=>{
  const panel=el('map-panel');
  if(!panel.hidden){panel.hidden=true;el('open-map').setAttribute('aria-expanded','false');return;}
  panel.hidden=false;el('open-map').setAttribute('aria-expanded','true');
  if(map){map.invalidateSize();return;}
  el('map-status').textContent=t('Loading map…');el('open-map').disabled=true;
  try{
    const L=await loadLeaflet();
    let point;try{point=coordinates(el('lat').value,el('lon').value);}catch{point={lat:0,lon:0};}
    const lat=Math.max(-85,Math.min(85,point.lat));
    map=L.map('map',{minZoom:2,maxZoom:18,maxBounds:[[-85,-180],[85,180]],maxBoundsViscosity:1}).setView([lat,point.lon],point.lat===0&&point.lon===0?2:9);
    const tiles=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:18,noWrap:true,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'});
    tiles.on('tileerror',()=>{el('map-status').textContent=t('Some map tiles failed to load. Coordinate entry remains available.');});tiles.addTo(map);
    marker=L.circleMarker([lat,point.lon],{radius:7,color:'#ffffff',weight:2,fillColor:'#2763b8',fillOpacity:1,interactive:false}).addTo(map);
    map.on('click',event=>{try{const p=coordinates(event.latlng.lat,Math.max(-180,Math.min(180,event.latlng.lng)));void choosePoint(p,t('Map selection'),false);}catch(error){el('map-status').textContent=t(error.message);}});
    el('map-status').textContent='';map.invalidateSize();
  }catch(error){el('map-status').textContent=t(error.message);}
  finally{el('open-map').disabled=false;}
});
for(const id of ['lat','lon'])el(id).addEventListener('change',()=>{
  try{const point=coordinates(el('lat').value,el('lon').value);void choosePoint(point,t('Manual coordinates'));}catch(error){invalidate();el('status').textContent=t(error.message);}
});
for(const id of [...fields,'endpoint'])el(id).addEventListener('input',()=>{
  if(id==='lat'||id==='lon'||id==='name')locationEpoch++;
  if(id==='lat'||id==='lon')hideWeather();
  if(id==='lang'&&defaultLocation){
    el('name').value=defaultPlaceName();
    renderSelection(el('name').value);
  }
  if(id==='name'){
    defaultLocation=false;
    renderSelection(displayName(el('name').value)||genericName());
  }
  invalidate();
});
el('layout').addEventListener('change',()=>{applyPreset();invalidate();});
for(const id of ['theme','animated','images'])el(id).addEventListener('change',syncControls);
el('style').addEventListener('change',()=>{syncControls();invalidate();});
for(const input of document.querySelectorAll('input[name="sections"],input[name="motion"]'))input.addEventListener('change',invalidate);
for(const [id,group] of [['days','daily'],['hours','hourly']])el(id).addEventListener('change',()=>{document.querySelector('input[name="sections"][value="'+group+'"]').checked=el(id).value!=='0';});
el('reset-design').addEventListener('click',()=>{
  const defaults={layout:'standard',theme:'auto',showName:'true',unit:'c',eclipse:'auto',animated:'true',images:'true',bg:'#ffffff',fg:'#182435',accent:'#2763b8'};
  for(const [id,value] of Object.entries(defaults))el(id).value=value;
  el('style-city').checked=true;
  applyPreset();
  setChecks('motion',['celestial','clouds','precipitation','atmosphere']);
  syncControls();
  invalidate();
});
const initialLang=new URLSearchParams(location.search).get('lang');el('lang').value=['en','ko','ja'].includes(initialLang)?initialLang:language;
el('name').value=defaultPlaceName();
renderSelection(el('name').value);
syncControls();
function revealSettingsAnchor(){
  const target=location.hash.slice(1);
  if(target!=='design-title'&&target!=='location-title')return;
  showSettingsTab(el('tab-basic'));
  requestAnimationFrame(()=>el(target).scrollIntoView());
}
revealSettingsAnchor();
window.addEventListener('hashchange',revealSettingsAnchor);
async function generate(){
  clearTimeout(previewTimer);
  const revision=++previewRevision;
  el('retry-weather').hidden=true;
  el('preview-note').textContent=t('Loading weather data…');
  if(initialServiceCheck){
    await initialServiceCheck;
    if(revision!==previewRevision)return;
  }
  const values=designValues();
  updateEmbed();
  // A missing/invalid endpoint must not prevent local preview rendering.
  let src='';
  try{
    if(endpoint()){
      const compatible={...values};
      if(values.images==='false'&&!imageToggle)Object.assign(compatible,{images:'true',style:'classic',animated:'false',eclipse:'off'});
      if(!twoDayForecast&&values.days==='2')compatible.days='3';
      src=widgetURL(endpoint(),compatible,{regionCodes}).toString();
      updateEmbed(src);
    }
  }
  catch(error){el('status').textContent=t(error.message);}
  if(!endpoint())el('status').textContent=t('Set a Worker URL to copy the widget code.');
  else if(src)el('status').textContent='';
  try{
    if(configured&&src&&forecastLayout){
      const image=new Image();
      const loaded=await new Promise(resolve=>{
        const finish=ok=>{
          clearTimeout(timeout);
          image.onload=image.onerror=null;
          if(!ok)image.removeAttribute('src');
          resolve(ok);
        };
        const timeout=setTimeout(()=>finish(false),8000);
        image.onload=()=>finish(true);
        image.onerror=()=>finish(false);
        image.src=src;
      });
      if(revision!==previewRevision)return;
      if(loaded){const old=el('preview');image.id='preview';image.alt=old.alt;image.width=480;old.replaceWith(image);
      el('preview-stage').hidden=false;
      if(previewObjectURL){URL.revokeObjectURL(previewObjectURL);previewObjectURL=null;}
      el('preview-note').textContent='';return;}
    }
    const result=await localPreview(values,{forecastArtworkFetcher:fetch});
    if(revision!==previewRevision)return;
    const objectURL=URL.createObjectURL(new Blob([result.svg],{type:'image/svg+xml;charset=utf-8'}));
    const oldURL=previewObjectURL;previewObjectURL=objectURL;
    el('preview').src=objectURL;
    el('preview-stage').hidden=false;
    if(oldURL)URL.revokeObjectURL(oldURL);
    el('preview-note').textContent=t('Weather data from Open-Meteo.');
  }catch{
    if(revision!==previewRevision)return;
    hideWeather();
    el('retry-weather').hidden=false;
    el('preview-note').textContent=t('Could not load weather for this location. Try again.');
  }
}
el('retry-weather').addEventListener('click',generate);
el('settings').addEventListener('submit',event=>{event.preventDefault();generate();});
el('format').addEventListener('change',()=>updateEmbed(lastSource));
el('endpoint').addEventListener('input',()=>{regionCodes=false;imageToggle=false;twoDayForecast=false;forecastLayout=false;serviceRevision++;el('service-status').textContent='';el('check-service').disabled=false;});
async function refreshService(refreshPreview=true){
  const revision=++serviceRevision;el('check-service').disabled=true;el('service-status').textContent=t('Checking service…');
  try{
    const origin=widgetURL(endpoint(),{lat:0,lon:0}).origin;
    const data=await checkService(origin);
    if(revision===serviceRevision){
      el('service-status').textContent=t('Service available')+' · v'+data.version;
      const supported=supportsRegionCodes(data.version);
      const visualSupport=supportsImageToggle(data.version);
      const forecastSupport=supportsTwoDayForecast(data.version);
      const forecastLayoutSupport=supportsForecastLayout(data.version);
      if(regionCodes!==supported||imageToggle!==visualSupport||twoDayForecast!==forecastSupport||forecastLayout!==forecastLayoutSupport){
        regionCodes=supported;imageToggle=visualSupport;twoDayForecast=forecastSupport;forecastLayout=forecastLayoutSupport;
        if(refreshPreview)invalidate();
      }
    }
  }catch{if(revision===serviceRevision){forecastLayout=false;el('service-status').textContent=t('Service unavailable');}}
  finally{if(revision===serviceRevision)el('check-service').disabled=false;}
}
el('check-service').addEventListener('click',()=>refreshService());
async function copyEmbed(format){
  const source=lastSource;
  if(!source)return;
  try{
    await navigator.clipboard.writeText(embedCode(source,format));
    if(source===lastSource)el('status').textContent=t('Code copied.');
  }catch{
    if(source!==lastSource)return;
    showSettingsTab(el('tab-code'));
    el('format').value=format;
    updateEmbed(source);
    el('output').focus();
    el('output').select();
    el('status').textContent=t('Copy the selected text manually.');
  }
}
for(const id of ['copy','copy-format'])el(id).addEventListener('click',()=>copyEmbed(el('format').value));
if(configured)initialServiceCheck=refreshService(false).finally(()=>{initialServiceCheck=null;});
generate();
