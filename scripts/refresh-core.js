import {validWeather} from '../src/weather.js';

export const staleAfterMinutes=45;
export function modelEpoch(weather){
  if(!Number.isFinite(weather?.utcOffsetSeconds)||typeof weather.time!=='string')return null;
  const t=Date.parse(weather.time+'Z')-weather.utcOffsetSeconds*1000;
  return Number.isFinite(t)?t:null;
}
export function snapshotWeather(snapshot,point){
  if(snapshot?.version!==1||snapshot.lat!==point.lat||snapshot.lon!==point.lon||!validWeather(snapshot.weather))return null;
  return snapshot.weather;
}
export function updateMetadata(weather,renderTime,fallback=false){
  const epoch=modelEpoch(weather);
  const age=epoch===null?null:(renderTime.getTime()-epoch)/60000;
  let generatedAt;
  try{
    const parts=new Intl.DateTimeFormat('en-CA',{timeZone:weather.timezone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(renderTime);
    const p=Object.fromEntries(parts.map(({type,value})=>[type,value]));
    generatedAt=p.year+'-'+p.month+'-'+p.day+' '+p.hour+':'+p.minute;
  }catch{generatedAt=renderTime.toISOString().slice(0,16).replace('T',' ')+' UTC';}
  return {generatedAt,stale:fallback||(age!==null&&age>=(weather.currentSource==='kma'?90:staleAfterMinutes)),fallback,ageMinutes:age===null?null:Math.max(0,Math.floor(age))};
}
export async function retrieveWeather(load,previous,{sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms)),onRetry=()=>{},now=()=>new Date()}={}){
  let error;
  for(let attempt=0;attempt<3;attempt++){
    try{
      const weather=await load();
      if(!validWeather(weather))throw Error('Invalid weather response');
      const before=modelEpoch(previous),after=modelEpoch(weather);
      if(before!==null&&after!==null&&after<before&&(previous?.currentSource??'open-meteo')===(weather.currentSource??'open-meteo'))throw Error('Provider returned older model data');
      const meta=updateMetadata(weather,now());
      if(meta.stale&&attempt<2)throw Error('Provider returned stale model data');
      return {weather,fallback:false,attempts:attempt+1};
    }catch(e){
      error=e;
      // Do not immediately retry a rate limit or a permanent client error.
      if(Number.isFinite(e?.status)&&e.status>=400&&e.status<500&&e.status!==408)break;
      if(attempt<2){onRetry(attempt+1,e);await sleep([2000,5000][attempt]);}
    }
  }
  if(previous)return {weather:previous,fallback:true,error};
  throw error??Error('Weather unavailable');
}
