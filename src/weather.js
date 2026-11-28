const forecast = 'https://api.open-meteo.com/v1/forecast';
export async function getWeather(options, fetcher = fetch) {
  const url = new URL(forecast);
  url.search = new URLSearchParams({latitude:String(options.lat),longitude:String(options.lon),timezone:'auto',forecast_days:'3',temperature_unit:'celsius',current:'temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code',daily:'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max'}).toString();
  const response = await fetcher(url, {signal:AbortSignal.timeout(8000),headers:{accept:'application/json'}});
  if (!response.ok) throw new Error('Weather provider unavailable');
  const data = await response.json();
  const c = data.current, d = data.daily;
  if (!c || !d || !Number.isFinite(c.temperature_2m) || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(c.time) || !Array.isArray(d.time) || d.time.length < 3) throw new Error('Invalid weather response');
  const number = value => Number.isFinite(value) ? value : null;
  return {temperature:c.temperature_2m, apparent:number(c.apparent_temperature),humidity:number(c.relative_humidity_2m),code:number(c.weather_code),day:c.is_day!==0,time:c.time,timezone:typeof data.timezone==='string'?data.timezone:'',days:d.time.slice(0,3).map((date,i)=>({date: /^\d{4}-\d{2}-\d{2}$/.test(date)?date:'',code:number(d.weather_code?.[i]),high:number(d.temperature_2m_max?.[i]),low:number(d.temperature_2m_min?.[i]),rain:number(d.precipitation_probability_max?.[i])}))};
}
