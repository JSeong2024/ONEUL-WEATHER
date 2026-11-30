import {createPreviewEngine} from './preview-engine.js?v=19';
import {widgetURL} from './location.js?v=6';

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

async function cityEngine(currentWeather,options,astro,fetcher,date,forecastAssets={}){
 const {weather,kind,scene}=classic.citySceneConditions(currentWeather,options.scene,astro.event);
 let cache=cityArtwork.get(fetcher);
 if(!cache){cache=new Map();cityArtwork.set(fetcher,cache);}
 for(const key of classic.cityBackgrounds(weather,scene,date,astro.event)){
   const image=await loadCityArtwork(cache,key,'backgrounds/'+classic.cityFiles[key],'image/webp',classic.isCityWebP,fetcher);
   if(!image)continue;
   const assets={...forecastAssets,[key]:image};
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
   return createPreviewEngine({},assets);
 }
 return createPreviewEngine({},forecastAssets);
}
const cache=new Map();
function weatherFor(o,fetcher,refresh){
 const key=o.lat+','+o.lon+','+Math.max(2,o.days??2),now=Date.now(),old=cache.get(key);
 if(!refresh&&old&&now-old.time<600000)return old.promise;
 const promise=classic.getWeather(o,fetcher).catch(error=>{if(cache.get(key)?.promise===promise)cache.delete(key);throw error;});
 cache.set(key,{time:now,promise});
 while(cache.size>8)cache.delete(cache.keys().next().value);
 return promise;
}
export function previewWeather(values,{fetcher=fetch,refresh=false}={}){
  return weatherFor(values,fetcher,refresh);
}
const iconCache=new WeakMap();
async function forecastArtwork(fetcher,images=true){
 if(!fetcher)return {};
 let cache=iconCache.get(fetcher);
 if(!cache){cache=new Map();iconCache.set(fetcher,cache);}
 const keys=['sunny','night','partly','partly-night','mostly','mostly-night','cloudy','fog','fog-night','rain','showers','showers-night','snow','sleet','thunder'];
 const entries=await Promise.all(['icon-umbrella',...(images?keys:[])].map(async key=>{
   if(!cache.has(key)){
     const pending=(async()=>{
       const response=await fetcher(new URL(key==='icon-umbrella'?'./assets/widget/umbrella-negative.png':'./assets/weather/'+key+'.png',import.meta.url),{signal:AbortSignal.timeout(10000)});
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
export async function localPreview(values,{fetcher=fetch,artworkFetcher=fetch,forecastArtworkFetcher=null,date=new Date(),refresh=false}={}){
 const url=widgetURL('https://preview.invalid',values);
 const o=classic.parseOptions(url.searchParams);
 const weather=await previewWeather(o,{fetcher,refresh});
 const astro=o.images!==false&&o.style==='city'?classic.getAstronomy(o,date,true):null;
 const assets=await forecastArtwork(forecastArtworkFetcher,o.images!==false);
 const engine=astro?await cityEngine(weather,o,astro,artworkFetcher,date,assets):createPreviewEngine({},assets);
 return {svg:engine.renderWeather(o,weather,date,astro)};
}
