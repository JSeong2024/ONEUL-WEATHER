import {createPreviewEngine} from './preview-engine.js';
import {widgetURL} from './location.js';

const assetBase='https://raw.githubusercontent.com/JSeong2024/ONEUL-WEATHER/main/assets/';
const manifest=[
 ...['clear','cloudy','rainy','snowy','foggy','dust'].flatMap(s=>['day','night'].map(t=>[s+'_'+t,'backgrounds/pixel_bg_'+s+'_'+t+'.png'])),
 ...Object.entries({celestial:['sun','moon_phases','stars'],atmosphere:['clouds','fog_layers','dust_particles'],precipitation:['rain_particles','snow_particles','hail_particles','lightning'],icons:['weather_icons'],eclipse:['solar_eclipse_partial','solar_eclipse_special','lunar_eclipse_penumbral','lunar_eclipse_partial','lunar_eclipse_total']}).flatMap(([dir,names])=>names.map(name=>[name,dir+'/'+name+'.png']))
];
const classic=createPreviewEngine();
let pixelPromise;
function pixelEngine(fetcher=fetch){
 if(!pixelPromise)pixelPromise=Promise.all(manifest.map(async ([key,path])=>{
   const response=await fetcher(assetBase+'pixel/'+path,{signal:AbortSignal.timeout(10000)});
   if(!response.ok)throw Error('Preview artwork unavailable.');
   const bytes=new Uint8Array(await response.arrayBuffer());
   if(bytes.length<8||bytes.length>100000||bytes[0]!==137||bytes[1]!==80||bytes[2]!==78||bytes[3]!==71)throw Error('Invalid preview artwork.');
   let binary='';for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
   return [key,'data:image/png;base64,'+btoa(binary)];
 })).then(rows=>createPreviewEngine(Object.fromEntries(rows))).catch(error=>{pixelPromise=null;throw error;});
 return pixelPromise;
}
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

async function cityEngine(currentWeather,options,astro,fetcher){
 const {weather,kind,scene}=classic.citySceneConditions(currentWeather,options.scene,astro.event);
 let cache=cityArtwork.get(fetcher);
 if(!cache){cache=new Map();cityArtwork.set(fetcher,cache);}
 for(const key of classic.cityBackgrounds(weather,scene)){
   const image=await loadCityArtwork(cache,key,'backgrounds/'+classic.cityFiles[key],'image/webp',classic.isCityWebP,fetcher);
   if(!image)continue;
   const assets={[key]:image};
   const eclipseFile=classic.cityEclipseFile(weather,kind,scene,astro.event);
   if(eclipseFile){
     const eclipse=await loadCityArtwork(cache,eclipseFile,'eclipse/'+eclipseFile,'image/png',classic.isCityEclipsePNG,fetcher);
     if(eclipse)assets[eclipseFile]=eclipse;
   }
   if(!assets[eclipseFile]&&key==='clear-night'&&kind===0&&scene!=='dust'){
     const phase=classic.cityMoonPhase(astro.phase);
     const moonKey='moon-'+phase;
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
 return classic;
}
const cache=new Map();
function weatherFor(o,fetcher){
 const key=o.lat+','+o.lon,now=Date.now(),old=cache.get(key);
 if(old&&now-old.time<600000)return old.promise;
 const promise=classic.getWeather(o,fetcher).catch(error=>{if(cache.get(key)?.promise===promise)cache.delete(key);throw error;});
 cache.set(key,{time:now,promise});
 while(cache.size>8)cache.delete(cache.keys().next().value);
 return promise;
}
// Explicit demo data only if provider fetch fails. Never describe it as live weather.
export function sampleWeather(date=new Date()){
 const dates=Array.from({length:2},(_,i)=>new Date(date.getTime()+i*86400000).toISOString().slice(0,10));
 return {temperature:18,apparent:17,humidity:60,code:1,day:true,time:dates[0]+'T12:00',timezone:'UTC',utcOffsetSeconds:0,wind:2,direction:90,uv:3,air:{pm10:12,pm25:6},sunrise:'06:30',sunset:'18:30',days:dates.map((d,i)=>({date:d,code:i%2,high:21+i%3,low:12+i%2,rain:10})),hours:Array.from({length:24},(_,i)=>({time:new Date(Date.parse(dates[0]+'T12:00Z')+i*3600000).toISOString().slice(0,16),temperature:18+i%4,code:1,rain:10,day:i<6||i>=18}))};
}
export async function localPreview(values,{fetcher=fetch,artworkFetcher=fetch,date=new Date()}={}){
 const url=widgetURL('https://preview.invalid',values);
 const o=classic.parseOptions(url.searchParams);
 const enginePromise=o.images!==false&&o.style==='pixel'?pixelEngine(artworkFetcher):Promise.resolve(classic);
 const [baseEngine,result]=await Promise.all([enginePromise,weatherFor(o,fetcher).then(weather=>({weather,sample:false}),()=>({weather:sampleWeather(date),sample:true}))]);
 const astro=o.images!==false&&o.style==='city'?classic.getAstronomy(o,date):null;
 const engine=astro?await cityEngine(result.weather,o,astro,artworkFetcher):baseEngine;
 return {svg:engine.renderWeather(o,result.weather,date,astro),sample:result.sample};
}
