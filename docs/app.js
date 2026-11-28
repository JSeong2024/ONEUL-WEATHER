import {countryCodes,coordinates,coordinateLabel,displayName,searchPlaces,widgetURL} from './location.js';
const el=id=>document.getElementById(id);
const fields=['lat','lon','name','lang','unit','theme','animated','style','scene','eclipse','layout','days','hours','bg','fg','accent'];
const checkValues=name=>[...document.querySelectorAll('input[name="'+name+'"]:checked')].map(input=>input.value).join(',')||'none';
const setChecks=(name,values)=>{for(const input of document.querySelectorAll('input[name="'+name+'"]'))input.checked=values.includes(input.value);};
const presets={compact:[0,0,['details']],standard:[3,6,['details','daily','metrics','hourly']],extended:[7,24,['details','daily','metrics','hourly']]};
function applyPreset(){const [days,hours,sections]=presets[el('layout').value];el('days').value=String(days);el('hours').value=String(hours);setChecks('sections',sections);}
function syncControls(){el('custom-colors').hidden=el('theme').value!=='custom';el('motion-controls').disabled=el('animated').value!=='true';}
function designValues(){return {...Object.fromEntries(fields.map(key=>[key,el(key).value])),sections:checkValues('sections'),motion:checkValues('motion')};}
let results=[],request=null,map=null,marker=null,mapLoading=null,selectionRevision=0;
const names=new Intl.DisplayNames([navigator.language||'en'],{type:'region'});
for(const [code,name] of countryCodes.map(code=>[code,names.of(code)]).sort((a,b)=>a[1].localeCompare(b[1]))) {
  const option=document.createElement('option');option.value=code;option.textContent=name+' ('+code+')';el('country').append(option);
}
function invalidate(){
  el('output').value='';el('copy').disabled=true;
  el('preview-note').textContent='Settings changed. Generate a widget to refresh the preview.';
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
  el('selected-location').textContent='Selected: '+(name||coordinateLabel(point))+(context?' · '+context:'')+' ('+coordinateLabel(point)+')';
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
  el('search-status').textContent=list.length?list.length+' matching location(s). Select one to continue.':'No matching locations. Try another spelling, country or area.';
}
el('location-search').addEventListener('submit',async event=>{
  event.preventDefault();request?.abort();const controller=new AbortController();request=controller;
  results=[];el('places').replaceChildren();el('results').hidden=true;el('area').value='';
  el('search-status').textContent='Searching…';el('search-button').setAttribute('aria-busy','true');
  try{
    const found=await searchPlaces(el('query').value,el('country').value,el('lang').value,fetch,controller.signal);
    if(request!==controller)return;
    results=found;el('results').hidden=!results.length;renderResults();
  }catch(error){if(request===controller&&!controller.signal.aborted)el('search-status').textContent=error.name==='TimeoutError'?'Location search timed out. Try again.':error.message;}
  finally{if(request===controller){request=null;el('search-button').removeAttribute('aria-busy');}}
});
for(const id of ['query','country','lang'])el(id).addEventListener('input',()=>{if(request){request.abort();request=null;el('search-button').removeAttribute('aria-busy');}results=[];el('results').hidden=true;el('search-status').textContent='';});
el('area').addEventListener('input',renderResults);
el('locate').addEventListener('click',()=>{
  if(!window.isSecureContext||!navigator.geolocation){el('selected-location').textContent='Location access requires a supported browser and HTTPS or localhost. Enter coordinates instead.';return;}
  const revision=++selectionRevision;
  el('locate').disabled=true;el('selected-location').textContent='Requesting device location…';
  navigator.geolocation.getCurrentPosition(position=>{
    el('locate').disabled=false;if(revision!==selectionRevision)return;
    try{const point=coordinates(position.coords.latitude,position.coords.longitude);selectLocation(point,coordinateLabel(point),'Device location');}catch(error){el('selected-location').textContent=error.message;}
  },error=>{el('locate').disabled=false;if(revision===selectionRevision)el('selected-location').textContent=error.code===1?'Location permission denied. Search or enter coordinates.':'Could not obtain device location. Search or enter coordinates.';},{enableHighAccuracy:false,timeout:10000,maximumAge:60000});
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
  el('map-status').textContent='Loading map…';el('open-map').disabled=true;
  try{
    const L=await loadLeaflet();
    let point;try{point=coordinates(el('lat').value,el('lon').value);}catch{point={lat:0,lon:0};}
    const lat=Math.max(-85,Math.min(85,point.lat));
    map=L.map('map',{minZoom:2,maxZoom:18,maxBounds:[[-85,-180],[85,180]],maxBoundsViscosity:1}).setView([lat,point.lon],point.lat===0&&point.lon===0?2:9);
    const tiles=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:18,noWrap:true,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'});
    tiles.on('tileerror',()=>{el('map-status').textContent='Some map tiles failed to load. Coordinate entry remains available.';});tiles.addTo(map);
    marker=L.circleMarker([lat,point.lon],{radius:7,color:'#ffffff',weight:2,fillColor:'#2763b8',fillOpacity:1,interactive:false}).addTo(map);
    map.on('click',event=>{try{const p=coordinates(event.latlng.lat,Math.max(-180,Math.min(180,event.latlng.lng)));selectLocation(p,coordinateLabel(p),'Map selection',false);}catch(error){el('map-status').textContent=error.message;}});
    el('map-status').textContent='';map.invalidateSize();
  }catch(error){el('map-status').textContent=error.message;}
  finally{el('open-map').disabled=false;}
});
for(const id of ['lat','lon'])el(id).addEventListener('change',()=>{
  selectionRevision++;
  try{const point=coordinates(el('lat').value,el('lon').value);selectLocation(point,el('name').value.trim()||coordinateLabel(point),'Manual coordinates');}catch(error){el('selected-location').textContent=error.message;invalidate();}
});
for(const id of [...fields,'endpoint'])el(id).addEventListener('input',invalidate);
el('layout').addEventListener('change',()=>{applyPreset();invalidate();});
for(const id of ['theme','animated'])el(id).addEventListener('change',syncControls);
for(const input of document.querySelectorAll('input[name="sections"],input[name="motion"]'))input.addEventListener('change',invalidate);
for(const [id,group] of [['days','daily'],['hours','hourly']])el(id).addEventListener('change',()=>{document.querySelector('input[name="sections"][value="'+group+'"]').checked=el(id).value!=='0';});
el('reset-design').addEventListener('click',()=>{for(const [id,value] of Object.entries({layout:'standard',theme:'auto',style:'pixel',unit:'c',scene:'auto',eclipse:'auto',animated:'true',bg:'#ffffff',fg:'#182435',accent:'#2763b8'}))el(id).value=value;applyPreset();setChecks('motion',['celestial','clouds','precipitation','atmosphere']);syncControls();invalidate();});
if(new URLSearchParams(location.search).get('lang')==='ko')el('lang').value='ko';
syncControls();
if(location.hash==='#design-title'||location.hash==='#location-title')requestAnimationFrame(()=>document.querySelector(location.hash)?.scrollIntoView());
el('settings').addEventListener('submit',event=>{
  event.preventDefault();
  try{
    const url=widgetURL(el('endpoint').value,designValues());
    const src=url.toString();
    el('output').value='![Weather]('+src+')';el('copy').disabled=false;
    el('preview-note').textContent='Loading weather data…';
    el('preview').onload=()=>{if(el('output').value)el('preview-note').textContent='Weather widget preview.';};
    el('preview').onerror=()=>{if(el('output').value)el('preview-note').textContent='Could not load the widget. Check the Worker URL and parameters.';};
    el('preview').src=src;el('status').textContent='';
  }catch(error){el('status').textContent=error.message;}
});
el('copy').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(el('output').value);el('status').textContent='Markdown copied.';}catch{el('output').select();el('status').textContent='Copy the selected text manually.';}});
