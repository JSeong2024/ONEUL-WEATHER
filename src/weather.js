const forecast='https://api.open-meteo.com/v1/forecast';
const airQuality='https://air-quality-api.open-meteo.com/v1/air-quality';
const number=value=>Number.isFinite(value)?value:null;
const probability=value=>Number.isFinite(value)&&value>=0&&value<=100?value:null;
const localDate=value=>typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value)&&Number.isFinite(Date.parse(value+'T00:00:00Z'))&&new Date(value+'T00:00:00Z').toISOString().slice(0,10)===value;
const localTime=value=>typeof value==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)&&localDate(value.slice(0,10))&&Number(value.slice(11,13))<24&&Number(value.slice(14,16))<60;
const offset=value=>Number.isFinite(value)&&Math.abs(value)<=18*3600?value:null;
const formatters=new Map();
function formatter(zone){
  if(!zone)return null;
  if(formatters.has(zone))return formatters.get(zone);
  let fmt=null;
  try{fmt=new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});}catch{}
  formatters.set(zone,fmt);while(formatters.size>64)formatters.delete(formatters.keys().next().value);
  return fmt;
}
const epoch=value=>Number.isSafeInteger(value)&&value>0&&value<4102444800?value:null;
function fixedStamp(seconds,utcOffset=0){
  return new Date((seconds+(offset(utcOffset)??0))*1000).toISOString().slice(0,19);
}
export function civilStamp(seconds,zone,utcOffset=0){
  if(epoch(seconds)===null)return '';
  const fmt=formatter(zone);
  if(fmt){
    const p=Object.fromEntries(fmt.formatToParts(new Date(seconds*1000)).map(x=>[x.type,x.value]));
    return p.year+'-'+p.month+'-'+p.day+'T'+p.hour+':'+p.minute+':'+p.second;
  }
  return fixedStamp(seconds,utcOffset);
}
export function weatherEpoch(w){
  if(epoch(w?.currentEpoch)!==null)return w.currentEpoch*1000;
  if(!localTime(w?.time)||offset(w.utcOffsetSeconds)===null)return null;
  return Date.parse(w.time+'Z')-w.utcOffsetSeconds*1000;
}
export function futureHour(h,w){
  const now=weatherEpoch(w);
  return epoch(h.epoch)!==null&&now!==null?h.epoch*1000>now:h.time>w.time;
}
// Only new epoch-aware records can be checked reliably against the local date.
export function sameForecastDay(w,now=Date.now()){
  if(epoch(w?.currentEpoch)===null)return true;
  return w.days?.[0]?.date===civilStamp(Math.floor(now/1000),w.timezone,w.utcOffsetSeconds).slice(0,10);
}
function stamp(value,zone,utcOffset){
  return localTime(value)?value:civilStamp(value,zone,utcOffset).slice(0,16);
}
function dateStamp(value,utcOffset){
  return localDate(value)?value:epoch(value)!==null?fixedStamp(value,utcOffset).slice(0,10):'';
}
function sunClock(value,date,zone,utcOffset){
  const time=stamp(value,zone,utcOffset);
  return localTime(time)&&time.slice(0,10)===date?time.slice(11):'—';
}
async function fetchJSON(url,fetcher,timeout){
  const response=await fetcher(url,{signal:AbortSignal.timeout(timeout),headers:{accept:'application/json'}});
  if(!response.ok){const error=new Error('Weather provider unavailable (HTTP '+response.status+')');error.status=response.status;throw error;}
  return response.json();
}
async function getAir(params,fetcher){
  try{
    const url=new URL(airQuality);
    url.search=new URLSearchParams({...params,current:'pm10,pm2_5'}).toString();
    const data=await fetchJSON(url,fetcher,5000),v=data?.current;
    return v&&(Number.isFinite(v.pm10)&&v.pm10>=0||Number.isFinite(v.pm2_5)&&v.pm2_5>=0)?{pm10:Number.isFinite(v.pm10)&&v.pm10>=0?v.pm10:null,pm25:Number.isFinite(v.pm2_5)&&v.pm2_5>=0?v.pm2_5:null,time:stamp(v.time,data.timezone,data.utc_offset_seconds)}:null;
  }catch{return null;}
}
// Explicit significance groups: thunderstorms, freezing/mixed precipitation, snow,
// rain, drizzle, fog, clouds and clear. Preserve the actual WMO code.
const significance=[[0],[1],[2],[3],[45,48],[51,53,55],[61,63,65,80,81,82],[71,73,75,77,85,86],[56,57,66,67],[95,96,99]];
const severity=new Map(significance.flatMap((group,rank)=>group.map(code=>[code,rank])));
export function summarizeHalf(hours,date,period){
  let code=null,rain=null;
  for(const h of hours){
    if(!h.time.startsWith(date+'T')||(Number(h.time.slice(11,13))<12?'am':'pm')!==period)continue;
    const rank=severity.get(h.code),previous=severity.get(code);
    if(rank!==undefined&&(previous===undefined||rank>previous||(rank===previous&&h.code>code)))code=h.code;
    const p=probability(h.rain);if(p!==null)rain=rain===null?p:Math.max(rain,p);
  }
  return {code,rain};
}
export function validWeather(w){
  return !!w&&Number.isFinite(w.temperature)&&localTime(w.time)&&typeof w.timezone==='string'&&typeof w.day==='boolean'&&Array.isArray(w.days)&&w.days.length>=2&&w.days.length<=7&&w.days.every((d,i)=>d&&localDate(d.date)&&(!i||d.date>w.days[i-1].date))&&Array.isArray(w.hours)&&w.hours.length<=24&&w.hours.every(h=>h&&localTime(h.time));
}
export async function getWeather(options,fetcher=fetch){
  const count=Math.max(2,Math.min(5,options.days??2));
  const params={latitude:String(options.lat),longitude:String(options.lon),timezone:'auto',timeformat:'unixtime'};
  const url=new URL(forecast);
  url.search=new URLSearchParams({...params,forecast_days:String(count),temperature_unit:'celsius',wind_speed_unit:'ms',current:'temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m,wind_direction_10m,rain,showers,snowfall,uv_index',hourly:'temperature_2m,weather_code,precipitation_probability,is_day',daily:'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset'}).toString();
  // Both providers are independent. The optional air request always handles rejection.
  const forecastPromise=fetchJSON(url,fetcher,8000);
  const airPromise=getAir(params,fetcher);
  const data=await forecastPromise;
  const c=data?.current,d=data?.daily,zone=typeof data?.timezone==='string'?data.timezone:'',utcOffset=offset(data?.utc_offset_seconds);
  const time=stamp(c?.time,zone,utcOffset),currentEpoch=epoch(c?.time);
  const dates=Array.isArray(d?.time)?d.time.slice(0,count).map(t=>dateStamp(t,utcOffset)):[];
  if(!c||!d||!Number.isFinite(c.temperature_2m)||!localTime(time)||dates.length<2||!dates.every((date,i)=>localDate(date)&&(!i||date>dates[i-1])))throw new Error('Invalid weather response');
  const h=data.hourly,forecastHours=[];
  if(Array.isArray(h?.time))for(let i=0;i<h.time.length&&forecastHours.length<count*25;i++){
    const instant=epoch(h.time[i]),time=stamp(h.time[i],zone,utcOffset);if(!localTime(time))continue;
    forecastHours.push({time,...(instant!==null?{epoch:instant}:{}),temperature:number(h.temperature_2m?.[i]),code:number(h.weather_code?.[i]),rain:probability(h.precipitation_probability?.[i]),day:h.is_day?.[i]!==0});
  }
  if(currentEpoch!==null)forecastHours.sort((a,b)=>(a.epoch??0)-(b.epoch??0));
  const hours=forecastHours.filter(h=>futureHour(h,{time,currentEpoch,utcOffsetSeconds:utcOffset})).slice(0,24);
  const half=(date,period)=>summarizeHalf(forecastHours,date,period);
  // Polar day/night can be encoded as equal sunrise/sunset timestamps.
  const solar=(date,i)=>{
    const rise=d.sunrise?.[i],set=d.sunset?.[i];
    if(rise!=null&&rise===set)return {sunrise:'—',sunset:'—'};
    return {sunrise:sunClock(rise,date,zone,utcOffset),sunset:sunClock(set,date,zone,utcOffset)};
  };
  // Open-Meteo does not include an issue time for these normalized fields.
  const source=value=>Number.isFinite(value)?{provider:'open-meteo'}:null;
  return {utcOffsetSeconds:utcOffset,...(currentEpoch!==null?{currentEpoch}:{}),air:await airPromise,hours,forecastHours,wind:number(c.wind_speed_10m),direction:number(c.wind_direction_10m),uv:number(c.uv_index),rainAmount:number(c.rain),showers:number(c.showers),snowAmount:number(c.snowfall),...solar(dates[0],0),temperature:c.temperature_2m,apparent:number(c.apparent_temperature),apparentSource:source(c.apparent_temperature),humidity:number(c.relative_humidity_2m),code:number(c.weather_code),day:c.is_day!==0,time,timezone:zone,days:dates.map((date,i)=>({date,am:half(date,'am'),pm:half(date,'pm'),...solar(date,i),code:number(d.weather_code?.[i]),high:number(d.temperature_2m_max?.[i]),low:number(d.temperature_2m_min?.[i]),highSource:source(d.temperature_2m_max?.[i]),lowSource:source(d.temperature_2m_min?.[i]),rain:probability(d.precipitation_probability_max?.[i])}))};
}
