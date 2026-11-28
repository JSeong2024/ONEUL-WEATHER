const forecast = 'https://api.open-meteo.com/v1/forecast';
export async function getWeather(options, fetcher = fetch) {
  const url = new URL(forecast);
  url.search = new URLSearchParams({latitude:String(options.lat),longitude:String(options.lon),timezone:'auto',forecast_days:'3',temperature_unit:'celsius',wind_speed_unit:'ms',current:'temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m,wind_direction_10m,rain,showers,snowfall,uv_index',hourly:'temperature_2m,weather_code,precipitation_probability,is_day',daily:'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset'}).toString();
  const response = await fetcher(url, {signal:AbortSignal.timeout(8000),headers:{accept:'application/json'}});
  if (!response.ok) throw new Error('Weather provider unavailable');
  const data = await response.json();
  const c = data.current, d = data.daily;
  if (!c || !d || !Number.isFinite(c.temperature_2m) || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(c.time) || !Array.isArray(d.time) || d.time.length < 3) throw new Error('Invalid weather response');
  const number = value => Number.isFinite(value) ? value : null;
  const h=data.hourly;
  const hours=Array.isArray(h?.time)?h.time.map((time,i)=>({time,temperature:number(h.temperature_2m?.[i]),code:number(h.weather_code?.[i]),rain:number(h.precipitation_probability?.[i]),day:h.is_day?.[i]!==0})).filter(x=>typeof x.time==='string'&&x.time>=c.time).slice(0,6):[];
  let air=null;
  try {
    const a=new URL('https://air-quality-api.open-meteo.com/v1/air-quality');
    a.search=new URLSearchParams({latitude:String(options.lat),longitude:String(options.lon),timezone:'auto',current:'pm10,pm2_5'}).toString();
    const response=await fetcher(a,{signal:AbortSignal.timeout(5000),headers:{accept:'application/json'}});
    if(response.ok){const v=(await response.json()).current;if(v)air={pm10:number(v.pm10),pm25:number(v.pm2_5),time:typeof v.time==='string'?v.time:''};}
  }catch{/* Air quality is optional. */}
  const clock=value=>typeof value==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)?value.slice(11):'—';
  return {utcOffsetSeconds:number(data.utc_offset_seconds),air,hours,wind:number(c.wind_speed_10m),direction:number(c.wind_direction_10m),uv:number(c.uv_index),rainAmount:number(c.rain),showers:number(c.showers),snowAmount:number(c.snowfall),sunrise:clock(d.sunrise?.[0]),sunset:clock(d.sunset?.[0]),temperature:c.temperature_2m, apparent:number(c.apparent_temperature),humidity:number(c.relative_humidity_2m),code:number(c.weather_code),day:c.is_day!==0,time:c.time,timezone:typeof data.timezone==='string'?data.timezone:'',days:d.time.slice(0,3).map((date,i)=>({date: /^\d{4}-\d{2}-\d{2}$/.test(date)?date:'',code:number(d.weather_code?.[i]),high:number(d.temperature_2m_max?.[i]),low:number(d.temperature_2m_min?.[i]),rain:number(d.precipitation_probability_max?.[i])}))};
}
