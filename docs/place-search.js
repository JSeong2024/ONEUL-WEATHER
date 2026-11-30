// Search is explicitly user initiated. No geolocation, persistent history or weather calls.
import {countryCodes, searchPlaces} from './location.js?v=9';
import {loadKoreanRegions, searchKoreanRegions} from './regions.js';
import {mountSearchableSelect} from './searchable-select.js?v=4';

function merge(local,global,limit=10){
 const seen=new Set(),fingerprints=new Map(),out=[];
 // Reserve space for overseas matches even when a Korean district has many subareas.
 const ordered=global.length?[...local.slice(0,6),...global,...local.slice(6)]:local;
 for(const p of ordered){
  const fingerprint=[p.countryCode,p.name,Number(p.lat).toFixed(3),Number(p.lon).toFixed(3)].join('|');
  const key=p.placeId||fingerprint,prior=fingerprints.get(fingerprint),local=Boolean(p.region);
  if(seen.has(key)||(prior&&(!p.placeId||prior.anonymous||prior.local!==local)))continue;
  seen.add(key);fingerprints.set(fingerprint,{local,anonymous:!p.placeId});out.push(p);
  if(out.length===limit)break;
 }
 return out;
}
export async function findPlaces(query,country,lang,{load=loadKoreanRegions,remote=searchPlaces,signal,onPartial}={}){
 const q=String(query).trim().normalize('NFC');
 if([...q].length<2||[...q].length>100)return {places:[],partial:false};
 if(country&&!countryCodes.includes(country))throw Error('Invalid country');
 let local=[],global=[],failed=0;
 const tasks=[];
 // The catalog is only useful for Korean names; KR filter still permits Latin searches via the provider.
 if((!country||country==='KR')&&/[\uac00-\ud7a3]/u.test(q)){
  tasks.push(Promise.resolve().then(()=>load()).then(rows=>{
   signal?.throwIfAborted();local=searchKoreanRegions(rows,q).map(place=>({...place,placeId:'KR:'+place.code}));
   if(local.length)onPartial?.(merge(local,global));
  }).catch(error=>{if(signal?.aborted)throw error;failed++;}));
 }
 tasks.push(Promise.resolve().then(()=>remote(q,country,lang,undefined,signal)).then(items=>{
  signal?.throwIfAborted();global=items.filter(p=>!country||p.countryCode===country);
 }).catch(error=>{if(signal?.aborted)throw error;failed++;}));
 await Promise.all(tasks);signal?.throwIfAborted();
 if(failed===tasks.length)throw Error('Location search unavailable');
 const places=merge(local,global);
 if(failed&&!places.length)throw Error('Location search incomplete');
 return {places,partial:failed>0};
}

export function mountPlaceSearch({t,selectedName,onChoose}){
 const root=document.getElementById('place-search'),input=document.getElementById('location-search'),filter=document.getElementById('country-filter'),list=document.getElementById('location-results'),status=document.getElementById('location-status');
 const cache=new Map();
 const toggle=document.getElementById('search-filter-toggle'),panel=document.getElementById('search-filter-panel');
 const tag=document.getElementById('search-country-tag'),tagName=document.getElementById('search-country-name'),clear=document.getElementById('clear-country-filter');
 const countryPicker=mountSearchableSelect(filter,{label:()=>filter.getAttribute('aria-label')||'Country',empty:()=>t('searchEmpty'),
  onChoose:()=>closeFilter(true),onEscape:()=>closeFilter(true)});
 let language='',message='',items=[],active=-1,timer,controller,revision=0,editing=false,composing=false;
 function tell(key=''){message=key;status.textContent=key?t(key):'';}
 function cancel(){clearTimeout(timer);controller?.abort();controller=undefined;++revision;}
 function highlight(i){
  active=i;for(const [n,el] of [...list.children].entries())el.setAttribute('aria-selected',String(n===i));
  if(i>=0){input.setAttribute('aria-activedescendant','place-result-'+i);list.children[i]?.scrollIntoView({block:'nearest'});}
  else input.removeAttribute('aria-activedescendant');
 }
 function render(places){
  items=places;list.replaceChildren();active=-1;input.removeAttribute('aria-activedescendant');
  for(const [i,p] of places.entries()){
   const option=document.createElement('div');option.id='place-result-'+i;option.setAttribute('role','option');option.setAttribute('aria-selected','false');
   const name=document.createElement('strong'),context=document.createElement('span');
   name.textContent=p.name;context.textContent=p.context||p.countryCode;
   option.append(name,context);option.addEventListener('pointerdown',e=>e.preventDefault());
   option.addEventListener('click',()=>pick(i));list.append(option);
  }
  list.hidden=!places.length;input.setAttribute('aria-expanded',String(places.length>0));
 }
 function syncFilter(){
  const active=Boolean(filter.value);
  tag.hidden=!active;tagName.textContent=active?(filter.selectedOptions[0]?.textContent||filter.value):'';
  toggle.classList.toggle('filter-active',active);
  toggle.setAttribute('aria-label',active?t('countryFilter')+': '+tagName.textContent:t('countryFilter'));
 }
 function closeFilter(focus=false,resume=true){
  if(panel.hidden)return;
  countryPicker.close();
  if(focus)input.focus();
  panel.hidden=true;toggle.setAttribute('aria-expanded','false');
  if(resume&&editing)schedule();
 }
 function openFilter(){
  if(!panel.hidden)return;
  cancel();render([]);tell();
  panel.hidden=false;toggle.setAttribute('aria-expanded','true');countryPicker.focus();
 }
 function close(){closeFilter(false,false);cancel();editing=false;composing=false;render([]);tell();input.value=selectedName();}
 function pick(i){const p=items[i];if(!p)return;close();onChoose(p);input.value=selectedName();}
 async function run(id,query,country,lang){
  if(id!==revision||!editing)return;
  const key=JSON.stringify([query,country,lang]),hit=cache.get(key);
  if(hit&&Date.now()-hit.time<300000){render(hit.places);tell(hit.places.length?'':'searchEmpty');return;}
  controller=new AbortController();const signal=controller.signal;
  try{
   const result=await findPlaces(query,country,lang,{signal,onPartial(places){if(id===revision&&!signal.aborted)render(places);}});
   if(id!==revision||signal.aborted)return;
   if(!result.partial){cache.set(key,{places:result.places,time:Date.now()});while(cache.size>30)cache.delete(cache.keys().next().value);}
   render(result.places);tell(result.partial?'searchPartial':result.places.length?'':'searchEmpty');
  }catch{if(id===revision&&!signal.aborted){render([]);tell('searchFailed');}}
 }
 function schedule(immediate=false){
  cancel();render([]);tell();
  if(composing||!editing||!panel.hidden)return;
  const query=input.value.trim().normalize('NFC');
  if([...query].length<2)return;
  tell('searchLoading');const id=revision,country=filter.value,lang=language;
  timer=setTimeout(()=>run(id,query,country,lang),immediate?0:400);
 }
 input.addEventListener('focus',()=>{if(!editing)input.select();});
 input.addEventListener('input',()=>{editing=true;if(!composing)schedule();});
 input.addEventListener('compositionstart',()=>{composing=true;cancel();render([]);tell();});
 input.addEventListener('compositionend',()=>{composing=false;editing=true;schedule();});
 input.addEventListener('keydown',e=>{
  if(e.isComposing||composing)return;
  if(e.key==='Escape'){e.preventDefault();close();}
  else if(e.key==='ArrowDown'||e.key==='ArrowUp'){
   if(!items.length)return;e.preventDefault();const step=e.key==='ArrowDown'?1:-1;
   highlight(active<0?(step>0?0:items.length-1):(active+step+items.length)%items.length);
  }else if(e.key==='Enter'){e.preventDefault();if(items.length)pick(active<0?0:active);else if(editing)schedule(true);}
 });
 toggle.addEventListener('click',()=>{if(panel.hidden)openFilter();else closeFilter(true);});
 toggle.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden){e.preventDefault();closeFilter(true);}});
 panel.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();closeFilter(true);}});
 filter.addEventListener('change',()=>{syncFilter();if(panel.hidden&&editing)schedule();});
 clear.addEventListener('click',()=>{filter.value='';countryPicker.sync();input.focus();syncFilter();closeFilter(false,false);if(editing)schedule();});
 root.addEventListener('focusout',e=>{if(!root.contains(e.relatedTarget))close();else if(!panel.hidden&&e.relatedTarget!==toggle&&!panel.contains(e.relatedTarget))closeFilter(false);});
 document.addEventListener('pointerdown',e=>{
  if(!root.contains(e.target)){if(editing||!panel.hidden)close();}
  else if(!panel.hidden&&!panel.contains(e.target)&&!toggle.contains(e.target))closeFilter(false);
 });
 function translate(){
  const next=document.documentElement.lang||'ko';
  if(next!==language){
   const selected=filter.value;language=next;
   let names;try{names=new Intl.DisplayNames([language],{type:'region'});}catch{}
   const labels=countryCodes.map(code=>[code,names?.of(code)||code]).sort((a,b)=>a[1].localeCompare(b[1],language));
   filter.replaceChildren(new Option(t('allCountries'),''),...labels.map(([code,label])=>new Option(label,code)));
   filter.value=selected;countryPicker.sync();input.placeholder=t('placePlaceholder');
   if(editing)schedule();else input.value=selectedName();
  }
  syncFilter();if(message)tell(message);
 }
 return {translate,sync:close,refreshName(){if(!editing)input.value=selectedName();}};
}
