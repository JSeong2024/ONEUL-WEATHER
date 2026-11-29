import {localPreview} from './preview.js';
import {publicEndpoint,endpointOrigin,embedCode,checkService} from './service.js';
import {language,t,matches,translatePage} from './i18n.js';
import {countryCodes,coordinates,coordinateLabel,displayName,searchPlaces,widgetURL} from './location.js';
const el=id=>document.getElementById(id);
const fields=['lat','lon','name','lang','unit','theme','animated','style','scene','eclipse','layout','days','hours','bg','fg','accent'];
const checkValues=name=>[...document.querySelectorAll('input[name="'+name+'"]:checked')].map(input=>input.value).join(',')||'none';
const setChecks=(name,values)=>{for(const input of document.querySelectorAll('input[name="'+name+'"]'))input.checked=values.includes(input.value);};
const presets={compact:[0,0,['details']],standard:[3,6,['details','daily','metrics','hourly']],extended:[7,24,['details','daily','metrics','hourly']]};
function applyPreset(){const [days,hours,sections]=presets[el('layout').value];el('days').value=String(days);el('hours').value=String(hours);setChecks('sections',sections);}
function syncControls(){
  const style=el('style').value;
  el('custom-colors').hidden=el('theme').value!=='custom';
  el('eclipse').disabled=style==='classic';
  el('scene').disabled=style==='classic';
  el('animated').disabled=style==='city';
  el('motion-controls').disabled=style==='city'||el('animated').value!=='true';
}
function designValues(){return {...Object.fromEntries(fields.map(key=>[key,el(key).value])),sections:checkValues('sections'),motion:checkValues('motion')};}
let results=[],request=null,map=null,marker=null,mapLoading=null,selectionRevision=0,previewTimer=null,lastSource='',previewRevision=0,serviceRevision=0,previewObjectURL=null;
let configured='';try{configured=endpointOrigin(publicEndpoint);}catch{console.warn('Invalid public service origin; using self-hosted mode.');}
const endpoint=()=>configured||el('endpoint').value.trim();
el('ui-lang').value=language;
el('ui-lang').addEventListener('change',()=>{const url=new URL(location.href);url.searchParams.set('ui',el('ui-lang').value);location.href=url.href;});
el('endpoint-field').hidden=!!configured;el('endpoint').required=false;el('endpoint').value=configured;
el('service-mode').textContent=configured?'Public service configured':'Self-hosted mode';
translatePage();
const names=new Intl.DisplayNames([language],{type:'region'});
for(const [code,name] of countryCodes.map(code=>[code,names.of(code)]).sort((a,b)=>a[1].localeCompare(b[1]))) {
  const option=document.createElement('option');option.value=code;option.textContent=name+' ('+code+')';el('country').append(option);
}
function invalidate(){
  clearTimeout(previewTimer);previewRevision++;lastSource='';el('output').value='';el('copy').disabled=true;
  el('preview-note').textContent=t('Settings changed. Generate a widget to refresh the preview.');
  previewTimer=setTimeout(generate,configured?900:350);
}
function updateMarker(point,zoom=false){
  if(!map)return;
  marker.setLatLng([Math.max(-85,Math.min(85,point.lat)),point.lon]);
  if(zoom)map.setView(marker.getLatLng(),Math.max(map.getZoom(),9));
}
function selectLocation(point,name,context='',zoom=true){
  selectionRevision++;
  el('lat').value=point.lat;el('lon').value=point.lon;
  el('name').value=displayName(name)||coordinateLabel(point);
  el('selected-location').textContent=t('Selected: ')+(name||coordinateLabel(point))+(context?' · '+context:'')+' ('+coordinateLabel(point)+')';
  updateMarker(point,zoom);invalidate();
  for(const button of el('places').querySelectorAll('button'))button.setAttribute('aria-pressed',String(button.dataset.point===coordinateLabel(point)));
}
function renderResults(){
  const area=el('area').value.trim().toLocaleLowerCase();
  const list=results.filter(p=>!area||(p.name+' '+p.context).toLocaleLowerCase().includes(area));
  el('places').replaceChildren();
  for(const p of list){
    const button=document.createElement('button');button.type='button';button.className='place';button.dataset.point=coordinateLabel(p);button.setAttribute('aria-pressed','false');
    const title=document.createElement('strong');title.textContent=p.name;
    const details=document.createElement('small');details.textContent=[p.context,coordinateLabel(p),p.timezone].filter(Boolean).join(' · ');
    button.append(title,details);button.addEventListener('click',()=>selectLocation(p,p.name,p.context));el('places').append(button);
  }
  el('search-status').textContent=list.length?matches(list.length):t('No matching locations. Try another spelling, country or area.');
}
el('location-search').addEventListener('submit',async event=>{
  event.preventDefault();request?.abort();const controller=new AbortController();request=controller;
  results=[];el('places').replaceChildren();el('results').hidden=true;el('area').value='';
  el('search-status').textContent=t('Searching…');el('search-button').setAttribute('aria-busy','true');
  try{
    const found=await searchPlaces(el('query').value,el('country').value,el('lang').value,fetch,controller.signal);
    if(request!==controller)return;
    results=found;el('results').hidden=!results.length;renderResults();
  }catch(error){if(request===controller&&!controller.signal.aborted)el('search-status').textContent=error.name==='TimeoutError'?t('Location search timed out. Try again.'):t(error.message);}
  finally{if(request===controller){request=null;el('search-button').removeAttribute('aria-busy');}}
});
for(const id of ['query','country','lang'])el(id).addEventListener('input',()=>{if(request){request.abort();request=null;el('search-button').removeAttribute('aria-busy');}results=[];el('results').hidden=true;el('search-status').textContent='';});
el('area').addEventListener('input',renderResults);
el('locate').addEventListener('click',()=>{
  if(!window.isSecureContext||!navigator.geolocation){el('selected-location').textContent=t('Location access requires a supported browser and HTTPS or localhost. Enter coordinates instead.');return;}
  const revision=++selectionRevision;
  el('locate').disabled=true;el('selected-location').textContent=t('Requesting device location…');
  navigator.geolocation.getCurrentPosition(position=>{
    el('locate').disabled=false;if(revision!==selectionRevision)return;
    try{const point=coordinates(position.coords.latitude,position.coords.longitude);selectLocation(point,coordinateLabel(point),t('Device location'));}catch(error){el('selected-location').textContent=t(error.message);}
  },error=>{el('locate').disabled=false;if(revision===selectionRevision)el('selected-location').textContent=error.code===1?t('Location permission denied. Search or enter coordinates.'):t('Could not obtain device location. Search or enter coordinates.');},{enableHighAccuracy:false,timeout:10000,maximumAge:60000});
});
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
    map.on('click',event=>{try{const p=coordinates(event.latlng.lat,Math.max(-180,Math.min(180,event.latlng.lng)));selectLocation(p,coordinateLabel(p),t('Map selection'),false);}catch(error){el('map-status').textContent=t(error.message);}});
    el('map-status').textContent='';map.invalidateSize();
  }catch(error){el('map-status').textContent=t(error.message);}
  finally{el('open-map').disabled=false;}
});
for(const id of ['lat','lon'])el(id).addEventListener('change',()=>{
  selectionRevision++;
  try{const point=coordinates(el('lat').value,el('lon').value);selectLocation(point,el('name').value.trim()||coordinateLabel(point),t('Manual coordinates'));}catch(error){el('selected-location').textContent=t(error.message);invalidate();}
});
for(const id of [...fields,'endpoint'])el(id).addEventListener('input',invalidate);
el('layout').addEventListener('change',()=>{applyPreset();invalidate();});
for(const id of ['theme','animated','style'])el(id).addEventListener('change',syncControls);
for(const input of document.querySelectorAll('input[name="sections"],input[name="motion"]'))input.addEventListener('change',invalidate);
for(const [id,group] of [['days','daily'],['hours','hourly']])el(id).addEventListener('change',()=>{document.querySelector('input[name="sections"][value="'+group+'"]').checked=el(id).value!=='0';});
el('reset-design').addEventListener('click',()=>{for(const [id,value] of Object.entries({layout:'standard',theme:'auto',style:'pixel',unit:'c',scene:'auto',eclipse:'auto',animated:'true',bg:'#ffffff',fg:'#182435',accent:'#2763b8'}))el(id).value=value;applyPreset();setChecks('motion',['celestial','clouds','precipitation','atmosphere']);syncControls();invalidate();});
const initialLang=new URLSearchParams(location.search).get('lang');el('lang').value=['en','ko','ja'].includes(initialLang)?initialLang:language;
if(language==='ko'&&el('name').value==='Seowon-gu')el('name').value='청주시 서원구';
el('selected-location').textContent=t('Selected: ')+el('name').value+' (36.625, 127.461)';
syncControls();
if(location.hash==='#design-title'||location.hash==='#location-title')requestAnimationFrame(()=>document.querySelector(location.hash)?.scrollIntoView());
async function generate(){
  clearTimeout(previewTimer);
  const revision=++previewRevision;
  const values=designValues();
  lastSource='';el('output').value='';el('copy').disabled=true;
  // A missing/invalid endpoint must not prevent local preview rendering.
  let src='';
  try{if(endpoint()){src=widgetURL(endpoint(),values).toString();lastSource=src;el('output').value=embedCode(src,el('format').value);el('copy').disabled=false;}}
  catch(error){el('status').textContent=t(error.message);}
  if(!endpoint())el('status').textContent=t('Preview works without a Worker. Set a Worker URL to copy a live widget.');
  else if(src)el('status').textContent='';
  el('preview-note').textContent=t('Loading weather data…');
  try{
    if(configured&&src){
      const image=new Image();
      const loaded=await new Promise(resolve=>{image.onload=()=>resolve(true);image.onerror=()=>resolve(false);image.src=src;});
      if(revision!==previewRevision)return;
      if(loaded){const old=el('preview');image.id='preview';image.alt=old.alt;image.width=480;old.replaceWith(image);
      if(previewObjectURL){URL.revokeObjectURL(previewObjectURL);previewObjectURL=null;}
      el('preview-note').textContent=t('Weather widget preview.');return;}
    }
    const result=await localPreview(values);
    if(revision!==previewRevision)return;
    const objectURL=URL.createObjectURL(new Blob([result.svg],{type:'image/svg+xml;charset=utf-8'}));
    const oldURL=previewObjectURL;previewObjectURL=objectURL;
    el('preview').src=objectURL;
    if(oldURL)URL.revokeObjectURL(oldURL);
    el('preview-note').textContent=t(result.sample?'Sample data · Weather provider unavailable.':'Local preview · Weather data from Open-Meteo.'); 
  }catch(error){if(revision===previewRevision)el('preview-note').textContent=t('Preview could not be updated. Check coordinates, network and artwork.');}
}
el('settings').addEventListener('submit',event=>{event.preventDefault();generate();});
el('format').addEventListener('change',()=>{if(lastSource)el('output').value=embedCode(lastSource,el('format').value);});
el('endpoint').addEventListener('input',()=>{serviceRevision++;el('service-status').textContent='';el('check-service').disabled=false;});
el('check-service').addEventListener('click',async()=>{
  const revision=++serviceRevision;el('check-service').disabled=true;el('service-status').textContent=t('Checking service…');
  try{
    const origin=widgetURL(endpoint(),{lat:0,lon:0}).origin;
    const data=await checkService(origin);
    if(revision===serviceRevision)el('service-status').textContent=t('Service available')+' · v'+data.version;
  }catch{if(revision===serviceRevision)el('service-status').textContent=t('Service unavailable');}
  finally{if(revision===serviceRevision)el('check-service').disabled=false;}
});
el('copy').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(el('output').value);el('status').textContent=t('Code copied.');}catch{el('output').select();el('status').textContent=t('Copy the selected text manually.');}});
generate();if(configured)el('check-service').click();
