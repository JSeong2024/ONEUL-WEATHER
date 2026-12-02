import {createPreviewEngine} from './preview-engine.js?v=141-cloud1';
import {widgetURL} from './location.js?v=141';
import {previewLayerAssets} from './city-preview-layers.js?v=141-wpc1';

const assetBase='https://raw.githubusercontent.com/JSeong2024/ONEUL-WEATHER/main/assets/';
const classic=createPreviewEngine();
// Reuse successful artwork and 404s during a preview session. Retry transient failures.
const cityArtwork=new WeakMap();
function loadCityArtwork(cache,key,path,mime,validate,fetcher){
 if(!cache.has(key)){
   const artwork=(async()=>{
     const response=await fetcher(assetBase+'city/'+path,{signal:AbortSignal.timeout(10000)});
     if(response.status===404)return null;
     if(!response.ok)throw Error('City artwork unavailable.');
     const data=new Uint8Array(await response.arrayBuffer());
     if(!validate(data))throw Error('Invalid City artwork.');
     let binary='';
     for(let i=0;i<data.length;i+=8192)binary+=String.fromCharCode(...data.subarray(i,i+8192));
     return 'data:'+mime+';base64,'+btoa(binary);
   })().catch(()=>{cache.delete(key);return null;});
   cache.set(key,artwork);
 }
 return cache.get(key);
}

async function cityArtworkFor(currentWeather,options,astro,fetcher,date){
 const {weather,kind,scene}=classic.citySceneConditions(currentWeather,options.scene,astro.event);
 let cache=cityArtwork.get(fetcher);
 if(!cache){cache=new Map();cityArtwork.set(fetcher,cache);}
 for(const key of classic.cityBackgrounds(weather,scene,date,astro.event)){
   const image=await loadCityArtwork(cache,key,'backgrounds/'+classic.cityFiles[key],'image/webp',classic.isCityWebP,fetcher);
   if(!image)continue;
   const assets={[key]:image};
   const eclipseFile=classic.cityEclipseFile(weather,kind,scene,astro.event);
   if(eclipseFile){
     const eclipse=await loadCityArtwork(cache,eclipseFile,'eclipse/'+eclipseFile,'image/png',classic.isCityEclipsePNG,fetcher);
     if(eclipse)assets[eclipseFile]=eclipse;
   }
   if(!assets[eclipseFile]&&scene!=='dust'&&((astro.track&&[0,1].includes(kind))||(key==='clear-night'&&kind===0))){
     const moonKey='moon-full';
     const file=classic.cityMoonFiles[moonKey];
     if(file){
       const moon=await loadCityArtwork(cache,moonKey,'celestial/'+file,'image/webp',classic.isCityWebP,fetcher);
       if(moon)assets[moonKey]=moon;
     }
   }
   await Promise.all(classic.cityEffectKeys(weather,kind,scene,options,!!assets[eclipseFile]).map(async key=>{
     const [file]=classic.cityEffectFiles[key];
     const artwork=await loadCityArtwork(cache,key,'effects/'+file,'image/webp',bytes=>classic.isCityEffectWebP(bytes,key),fetcher);
     if(artwork)assets[key]=artwork;
   }));
   return assets;
 }
 return {};
}
const caches=new WeakMap();
function cacheFor(fetcher){let c=caches.get(fetcher);if(!c){c=new Map();caches.set(fetcher,c);}return c;}
async function loadWeather(o,fetcher,workerOrigin,region){
  if(workerOrigin){
    try{
      const url=widgetURL(workerOrigin,{lat:o.lat,lon:o.lon,region,days:o.days,dailyStyle:o.days>2?'cards':'summary'},{regionCodes:true});
      url.pathname='/weather.json';
      const response=await fetcher(url,{signal:AbortSignal.timeout(18000),headers:{accept:'application/json'}});
      if(response.status===429)throw Object.assign(Error('Weather request limit reached'),{rateLimited:true});
      if(response.ok){
        const data=await response.json();
        if(classic.validWeather(data?.weather)&&data.weather.days.length>=Math.max(2,o.days??2))return {weather:data.weather,source:'worker',stale:data.stale===true};
      }
    }catch(error){if(error.rateLimited)throw error;}
  }
  const weather=await classic.getWeather(o,fetcher);
  return {weather,source:'open-meteo',stale:false};
}
function weatherFor(o,fetcher,refresh,workerOrigin='',region=''){
 const cache=cacheFor(fetcher),key=workerOrigin+'|'+(region||o.lat+','+o.lon),count=Math.max(2,o.days??2),now=Date.now(),old=cache.get(key);
 if(old&&old.count>=count&&(old.pending||(!refresh&&now-old.time<old.ttl&&classic.sameForecastDay(old.data?.weather,now))))return old.promise;
 const entry={count,time:now,pending:true,ttl:600000};
 const promise=loadWeather(o,fetcher,workerOrigin,region).then(data=>{
   entry.pending=false;entry.data=data;entry.time=Date.now();entry.count=data.weather.days.length;
   entry.ttl=data.stale||!data.weather.air||workerOrigin&&data.source!=='worker'?60000:600000;
   return data;
 }).catch(error=>{
   entry.pending=false;
   if(cache.get(key)===entry){if(old?.data&&!old.data.stale&&old.data.weather.days.length>=count&&now-old.time<1800000&&classic.sameForecastDay(old.data.weather,now))cache.set(key,old);else cache.delete(key);}
   if(!error.rateLimited&&old?.data&&!old.data.stale&&old.data.weather.days.length>=count&&now-old.time<1800000&&classic.sameForecastDay(old.data.weather,now))return {...old.data,stale:true};
   throw error;
 });
 entry.promise=promise;cache.set(key,entry);
 while(cache.size>8)cache.delete(cache.keys().next().value);
 return promise;
}
export async function previewWeather(values,{fetcher=fetch,refresh=false,workerOrigin='',region=''}={}){
  return (await weatherFor(values,fetcher,refresh,workerOrigin,region)).weather;
}
const iconCache=new WeakMap();
async function forecastArtwork(fetcher,keys){
 if(!fetcher)return {};
 let cache=iconCache.get(fetcher);
 if(!cache){cache=new Map();iconCache.set(fetcher,cache);}
 const entries=await Promise.all(keys.map(async key=>{
   if(!cache.has(key)){
     const pending=(async()=>{
       const response=await fetcher(new URL(key==='icon-umbrella'?'./assets/widget/umbrella-negative.png':'./assets/weather/'+key+'.png?v=2',import.meta.url),{signal:AbortSignal.timeout(10000)});
       if(!response.ok)throw Error('Forecast artwork unavailable');
       const bytes=new Uint8Array(await response.arrayBuffer());
       if(bytes.length<33||bytes.length>200000||bytes[0]!==137||bytes[1]!==80||bytes[2]!==78||bytes[3]!==71)throw Error('Invalid PNG');
       let binary='';for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
       return 'data:image/png;base64,'+btoa(binary);
     })().catch(()=>{cache.delete(key);return null;});
     cache.set(key,pending);
   }
   return [key==='icon-umbrella'?key:'weather-'+key,await cache.get(key)];
 }));
 return Object.fromEntries(entries.filter(([,value])=>value));
}
export async function localPreview(values,{fetcher=fetch,artworkFetcher=fetch,forecastArtworkFetcher=null,date=new Date(),refresh=false,workerOrigin=''}={}){
 const url=widgetURL('https://preview.invalid',values);
 const o=classic.parseOptions(url.searchParams);
 const {weather,source,stale}=await weatherFor(o,fetcher,refresh,workerOrigin,values.region);
 const astro=o.images!==false&&o.style==='city'?classic.getAstronomy(o,date,true):null;
 const [icons,scene,layers]=await Promise.all([forecastArtwork(forecastArtworkFetcher,classic.forecastArtworkRequirements(o,weather)),astro?cityArtworkFor(weather,o,astro,artworkFetcher,date):{},previewLayerAssets(classic,o,weather,date,astro,artworkFetcher,assetBase)]);
 const engine=createPreviewEngine({}, {...icons,...scene});
 const metadata=stale?{generatedAt:date.toISOString().slice(0,16).replace('T',' ')+' UTC',stale:true,fallback:true}:null;
 return {svg:engine.renderWeather(o,weather,date,astro,metadata,layers),source,stale};
}
