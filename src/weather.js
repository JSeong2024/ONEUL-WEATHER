const forecast='https://api.open-meteo.com/v1/forecast';
const airQuality='https://air-quality-api.open-meteo.com/v1/air-quality';
const number=value=>Number.isFinite(value)?value:null;
const probability=value=>Number.isFinite(value)&&value>=0&&value<=100?value:null;
const localDate=value=>typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value)&&Number.isFinite(Date.parse(value+'T00:00:00Z'))&&new Date(value+'T00:00:00Z').toISOString().slice(0,10)===value;
const localTime=value=>typeof value==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)&&localDate(value.slice(0,10))&&Number(value.slice(11,13))<24&&Number(value.slice(14,16))<60;
const clock=value=>localTime(value)?value.slice(11):'—';
async function fetchJSON(url,fetcher,timeout){
  const response=await fetcher(url,{signal:AbortSignal.timeout(timeout),headers:{accept:'application/json'}});
  if(!response.ok){const error=new Error('Weather provider unavailable (HTTP '+response.status+')');error.status=response.status;throw error;}
  return response.json();
}
async function getAir(params,fetcher){
  try{
    const url=new URL(airQuality);
    url.search=new URLSearchParams({...params,current:'pm10,pm2_5'}).toString();
    const v=(await fetchJSON(url,fetcher,5000))?.current;
    return v&&(Number.isFinite(v.pm10)||Number.isFinite(v.pm2_5))?{pm10:number(v.pm10),pm25:number(v.pm2_5),time:localTime(v.time)?v.time:''}:null;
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
  const params={latitude:String(options.lat),longitude:String(options.lon),timezone:'auto'};
  const url=new URL(forecast);
  url.search=new URLSearchParams({...params,forecast_days:String(count),temperature_unit:'celsius',wind_speed_unit:'ms',current:'temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m,wind_direction_10m,rain,showers,snowfall,uv_index',hourly:'temperature_2m,weather_code,precipitation_probability,is_day',daily:'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset'}).toString();
  // Both providers are independent. The optional air request always handles rejection.
  const forecastPromise=fetchJSON(url,fetcher,8000);
  const airPromise=getAir(params,fetcher);
  const data=await forecastPromise;
  const c=data?.current,d=data?.daily;
  if(!c||!d||!Number.isFinite(c.temperature_2m)||!localTime(c.time)||!Array.isArray(d.time)||d.time.length<2||!d.time.slice(0,count).every((date,i)=>localDate(date)&&(!i||date>d.time[i-1])))throw new Error('Invalid weather response');
  const h=data.hourly,forecastHours=[];
  if(Array.isArray(h?.time))for(let i=0;i<h.time.length&&forecastHours.length<count*25;i++){
    const time=h.time[i];if(!localTime(time))continue;
    forecastHours.push({time,temperature:number(h.temperature_2m?.[i]),code:number(h.weather_code?.[i]),rain:probability(h.precipitation_probability?.[i]),day:h.is_day?.[i]!==0});
  }
  const hours=forecastHours.filter(h=>h.time>c.time).slice(0,24);
  const half=(date,period)=>summarizeHalf(forecastHours,date,period);
  // Open-Meteo does not include an issue time for these normalized fields.
  const source=value=>Number.isFinite(value)?{provider:'open-meteo'}:null;
  return {utcOffsetSeconds:number(data.utc_offset_seconds),air:await airPromise,hours,forecastHours,wind:number(c.wind_speed_10m),direction:number(c.wind_direction_10m),uv:number(c.uv_index),rainAmount:number(c.rain),showers:number(c.showers),snowAmount:number(c.snowfall),sunrise:clock(d.sunrise?.[0]),sunset:clock(d.sunset?.[0]),temperature:c.temperature_2m,apparent:number(c.apparent_temperature),apparentSource:source(c.apparent_temperature),humidity:number(c.relative_humidity_2m),code:number(c.weather_code),day:c.is_day!==0,time:c.time,timezone:typeof data.timezone==='string'?data.timezone:'',days:d.time.slice(0,count).filter(localDate).map((date,i)=>({date,am:half(date,'am'),pm:half(date,'pm'),sunrise:clock(d.sunrise?.[i]),sunset:clock(d.sunset?.[i]),code:number(d.weather_code?.[i]),high:number(d.temperature_2m_max?.[i]),low:number(d.temperature_2m_min?.[i]),highSource:source(d.temperature_2m_max?.[i]),lowSource:source(d.temperature_2m_min?.[i]),rain:probability(d.precipitation_probability_max?.[i])}))};
}
