import test from 'node:test';
import assert from 'node:assert/strict';
import {parseOptions} from '../src/options.js';
import {renderWeather} from '../src/render.js';
import {getWeather,validWeather} from '../src/weather.js';
import {widgetURL} from '../docs/location.js';
const options=q=>parseOptions(new URLSearchParams('lat=36.625&lon=127.461&lang=ko&eclipse=off&'+q));
const dates=Array.from({length:7},(_,i)=>'2026-12-0'+(i+1));
const times=Array.from({length:24},(_,i)=>dates[0]+'T'+String(i).padStart(2,'0')+':00');
const w={temperature:8,apparent:6,humidity:45,day:true,code:0,time:times[0],timezone:'Asia/Seoul',utcOffsetSeconds:32400,days:dates.map(date=>({date,code:0,high:12,low:1,rain:0})),hours:times.map(time=>({time,temperature:8,code:0,rain:0,day:true})),wind:2,direction:45,uv:1,air:{pm10:10,pm25:5}};
const render=q=>renderWeather(options(q),w,new Date('2026-12-01T00:00:00Z'));
const height=svg=>Number(svg.match(/<svg[^>]* height="(\d+)"/)[1]);
test('layout presets preserve standard sizing and support extended forecasts',()=>{
  const compact=render('layout=compact&style=classic'),standard=render('layout=standard&style=classic'),extended=render('layout=extended&style=classic');
  assert.equal(height(standard),448);assert.equal(height(compact),178);assert.equal(height(extended),670);
  assert.doesNotMatch(compact,/시간별 예보|미세먼지|내일/);
  assert.match(standard,/내일/);assert.doesNotMatch(standard,/12월 3일|>06:00</);
  assert.match(extended,/내일/);assert.doesNotMatch(extended,/12월 3일/);assert.match(extended,/>23:00</);
  assert.equal(height(render('layout=standard&style=pixel')),height(render('layout=standard&style=city')));
});
test('explicit sections and forecast lengths override presets',()=>{
  for(const days of [2,3,5,7]){
    assert.equal(options('days='+days).days,2);
    assert.match(render('layout=compact&days='+days),/내일/);
  }
  const svg=render('layout=extended&days=5&hours=12&sections=daily,hourly');
  assert.match(svg,/내일/);assert.doesNotMatch(svg,/12월 3일|체감온도|미세먼지|>12:00</);
  assert.match(svg,/>11:00</);assert.match(svg,/Open-Meteo/);
  assert.equal(height(render('sections=none&style=classic')),178);
  assert.doesNotMatch(render('days=0&hours=0'),/내일|시간별 예보/);
});
test('custom palette and per-group motion use validated values',()=>{
  const o={...options('theme=custom&bg=%23112233&fg=%23FFFFFF&accent=%23ABCDEF&motion=clouds'),style:'pixel'};
  const svg=renderWeather(o,w,new Date('2026-12-01T00:00:00Z'));
  assert.match(svg,/\.bg\{fill:#112233;stroke:#ABCDEF/);
  assert.match(svg,/\.accent\{fill:#ABCDEF/);
  assert.match(svg,/\.px-star,\.star,\.sun-spin,\.px-rain/);
  assert.doesNotMatch(render('animated=false&motion=none'),/@keyframes/);
  for(const query of ['bg=red','fg=%23fff','accent=%23FFFFFF%3Cscript%3E','layout=large','days=4','hours=48','sections=invalid','motion=clouds,clouds'])assert.throws(()=>options(query));
});
test('provider requests two days and supports 24 hours across midnight',async()=>{
  const hourly=[dates[0]+'T23:00',...times.map(time=>dates[1]+time.slice(10))];
  const data={timezone:'Asia/Seoul',current:{time:dates[0]+'T23:15',temperature_2m:8,is_day:0,weather_code:0},daily:{time:dates.slice(0,2),weather_code:[2,61]},hourly:{time:hourly,temperature_2m:hourly.map(()=>8),weather_code:hourly.map(()=>0)}};
  const fetcher=async url=>{if(url.hostname.startsWith('air-quality'))return Response.json({current:{pm10:10}});assert.equal(url.searchParams.get('forecast_days'),'2');return Response.json(data);};
  const result=await getWeather(options('layout=extended'),fetcher);
  assert.equal(result.days.length,2);assert.equal(result.hours.length,24);assert.equal(result.hours[23].time,dates[1]+'T23:00');assert.equal(validWeather(result),true);assert.equal(validWeather(w),true);
});
test('daily panel shows a weather icon only for tomorrow',()=>{
  const weather={...w,days:[{...w.days[0],code:3},{...w.days[1],code:61}]};
  const svg=renderWeather(options('style=classic&sections=daily'),weather);
  assert.match(svg,/오늘 예상 최고·최저<\/text><text/);
  assert.match(svg,/내일<\/text><g[^>]*><title>비<\/title>/);
  const withDetails=renderWeather(options('style=classic&sections=details,daily'),weather);
  const tomorrowX=withDetails.match(/translate\((\d+) \d+\)"><text class="muted" x="0" y="11" font-size="12">내일/)[1];
  const detailXs=[...withDetails.matchAll(/<text x="(\d+)" y="\d+" font-size="\d+" class="muted">(?:체감온도|습도|강수확률 \(일 최대\))<\/text>/g)].map(match=>match[1]);
  assert.deepEqual(detailXs,[tomorrowX,tomorrowX,tomorrowX]);
});
test('configurator serializes all customization options safely',()=>{
  const url=widgetURL('https://example.workers.dev',{lat:0,lon:0,layout:'extended',days:7,hours:24,sections:'daily,hourly',motion:'none',theme:'custom',bg:'#112233',fg:'#ffffff',accent:'#aabbcc'});
  assert.equal(url.searchParams.get('sections'),'daily,hourly');assert.equal(url.searchParams.get('motion'),'none');assert.equal(url.searchParams.get('bg'),'#112233');
  assert.equal(widgetURL('https://example.workers.dev',{lat:0,lon:0,theme:'dark',bg:'#ffffff'}).searchParams.has('bg'),false);
});

test('image switch defaults on and has backward-compatible URL serialization',()=>{
 assert.equal(options('').images,true);
 assert.equal(options('images=false').images,false);
 assert.throws(()=>options('images=invalid'));
 assert.throws(()=>options('images=true&images=false'));
 assert.equal(height(render('style=pixel&images=false')),height(render('style=classic')));
 assert.equal(height(render('style=city&images=false')),height(render('style=classic')));
 const base='https://example.workers.dev',point={lat:0,lon:0,style:'city'};
 assert.equal(widgetURL(base,{...point,images:true}).searchParams.has('images'),false);
 assert.equal(widgetURL(base,{...point,images:false}).searchParams.get('images'),'false');
 assert.equal(widgetURL(base,point).searchParams.has('images'),false);
});
