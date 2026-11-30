// Live checks against the provider by default; --worker checks the deployed service.
import assert from 'node:assert/strict';
import {getWeather,validWeather,weatherEpoch,civilStamp} from '../src/weather.js';
const worker=process.argv.includes('--worker');
const cases=[
 ['Seoul',37.506,127.006,'Asia/Seoul'],
 ['Tokyo',35.694,139.703,'Asia/Tokyo'],
 ['New York',40.713,-74.006,'America/New_York'],
 ['Kathmandu',27.717,85.324,'Asia/Kathmandu'],
 ['Chatham',-43.953,-176.559,'Pacific/Chatham'],
 ['Sydney',-33.869,151.209,'Australia/Sydney'],
 ['Longyearbyen',78.223,15.646,'Arctic/Longyearbyen']
];
for(const [name,lat,lon,zone] of cases){
 let w;
 if(worker){
  const url=new URL('https://oneul-weather.oneul.workers.dev/weather.json');
  url.search=new URLSearchParams({lat,lon,days:'3',dailyStyle:'cards'});
  const res=await fetch(url,{signal:AbortSignal.timeout(30000)});assert.ok(res.ok,name+' HTTP '+res.status);
  const data=await res.json();assert.equal(data.stale,false);w=data.weather;
 }else w=await getWeather({lat,lon,days:3});
 assert.ok(validWeather(w),name);
 // Svalbard is linked to Europe/Oslo in some provider releases.
 assert.ok(w.timezone===zone||(name==='Longyearbyen'&&w.timezone==='Europe/Oslo'),name+' '+w.timezone);
 assert.ok(Number.isSafeInteger(w.currentEpoch),name);
 assert.equal(w.time,civilStamp(w.currentEpoch,w.timezone,w.utcOffsetSeconds).slice(0,16));
 assert.ok(w.hours.every((h,i)=>Number.isSafeInteger(h.epoch)&&h.epoch*1000>weatherEpoch(w)&&(!i||h.epoch>w.hours[i-1].epoch)),name+' hourly order');
 assert.equal(w.days.length,3);assert.ok(w.days.every(d=>/^\d{4}-\d{2}-\d{2}$/.test(d.date)));
 if(name!=='Seoul')assert.notEqual(w.kmaUsed,true);
 if(name==='Longyearbyen'&&['11','12','01'].includes(w.days[0].date.slice(5,7))){assert.equal(w.sunrise,'—');assert.equal(w.sunset,'—');}
 console.log('GLOBAL_LIVE',name,w.timezone,w.utcOffsetSeconds,w.time,w.sunrise,w.sunset,w.hours.length);
}
