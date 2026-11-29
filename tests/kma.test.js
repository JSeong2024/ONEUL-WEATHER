import test from 'node:test';
import assert from 'node:assert/strict';
import {gridCoordinates,baseSlot,kmaWeatherCode,enrichKma} from '../src/kma.js';
import {updateMetadata} from '../scripts/refresh-core.js';
import {renderWeather} from '../src/render.js';
import {parseOptions} from '../src/options.js';

const now=new Date('2026-11-29T02:45:00Z');
const point={lat:36.625,lon:127.461};
const weather={temperature:5,apparent:4,humidity:50,wind:1,direction:90,code:0,day:true,time:'2026-11-29T11:45',timezone:'Asia/Seoul',utcOffsetSeconds:32400,air:{pm10:10,pm25:5},hours:[{time:'2026-11-29T12:00',temperature:6,code:0,rain:0,day:true}],days:['2026-11-29','2026-11-30','2026-12-01'].map(date=>({date,high:10,low:0,code:0,rain:0}))};
test('KMA grid and delivery cutoff handle Korean midnight',()=>{
 assert.deepEqual(gridCoordinates(37.5665,126.978),{nx:60,ny:127});
 assert.deepEqual(gridCoordinates(point.lat,point.lon),{nx:68,ny:106});
 const midnight=new Date('2026-11-28T15:05:00Z');
 assert.deepEqual(baseSlot('observation',midnight),{base_date:'20261128',base_time:'2300'});
 assert.deepEqual(baseSlot('ultra',midnight),{base_date:'20261128',base_time:'2330'});
 assert.deepEqual(baseSlot('village',midnight),{base_date:'20261128',base_time:'2300'});
 assert.equal(baseSlot('village',new Date('2026-11-29T02:09:00Z')).base_time,'0800');
 assert.equal(baseSlot('village',new Date('2026-11-29T02:10:00Z')).base_time,'1100');
 assert.equal(baseSlot('ultra',now).base_time,'1130');
});
test('KMA weather categories preserve missing values',()=>{
 assert.equal(kmaWeatherCode(0,1),0);assert.equal(kmaWeatherCode(0,4),3);
 assert.equal(kmaWeatherCode(3,1),73);assert.equal(kmaWeatherCode(1,4,2),95);
 assert.equal(kmaWeatherCode(-999,1),null);assert.equal(kmaWeatherCode(0,null),null);
});
function responseFor(url){
 const p=url.searchParams,common={baseDate:p.get('base_date'),baseTime:p.get('base_time'),nx:Number(p.get('nx')),ny:Number(p.get('ny'))};
 const obs=url.pathname.endsWith('getUltraSrtNcst'),near=url.pathname.endsWith('getUltraSrtFcst');
 const values=obs?{T1H:'2.5',REH:'75',WSD:'2',VEC:'180',PTY:'0',RN1:'0'}:near?{T1H:'4.5',PTY:'0',SKY:'4',POP:'20'}:{TMP:'7',PTY:'0',SKY:'1',POP:'10',TMX:'12',TMN:'-2'};
 const rows=Object.entries(values).map(([category,value])=>({...common,category,...(obs?{obsrValue:value}:{fcstDate:'20261129',fcstTime:'1200',fcstValue:value})}));
 return Response.json({response:{header:{resultCode:'00'},body:{totalCount:rows.length,items:{item:rows}}}});
}
test('KMA enriches current and forecast data without losing complementary metrics',async()=>{
 const calls=[];const result=await enrichKma(point,weather,{now,serviceKey:'test+/=',fetcher:async url=>{calls.push(url);assert.equal(url.searchParams.get('serviceKey'),'test+/=');assert.equal(url.hostname,'apis.data.go.kr');return responseFor(url);}});
 assert.equal(calls.length,3);assert.equal(result.temperature,2.5);assert.equal(result.humidity,75);
 assert.equal(result.currentSource,'kma');assert.equal(result.kmaUsed,true);assert.equal(result.time,'2026-11-29T11:00');
 assert.equal(result.hours[0].temperature,4.5);assert.equal(result.hours[0].code,3);assert.equal(result.hours[0].rain,20);
 assert.equal(result.days[0].high,12);assert.equal(result.days[0].low,-2);assert.equal(result.air,weather.air);assert.equal(weather.temperature,5);
 assert.equal(updateMetadata(result,now).stale,false);
 const svg=renderWeather(parseOptions(new URLSearchParams('lat=36.625&lon=127.461&lang=ko')),result,now);
 assert.match(svg,/기상청 · Open-Meteo · CAMS ENSEMBLE/);assert.match(svg,/관측 시각/);
});
test('missing key, overseas or failed provider preserves Open-Meteo without leaking errors',async()=>{
 const never=()=>assert.fail('unexpected KMA request');
 assert.equal(await enrichKma(point,weather,{fetcher:never}),weather);
 const overseas={...weather,timezone:'Asia/Tokyo'};
 assert.equal(await enrichKma(point,overseas,{serviceKey:'key',fetcher:never}),overseas);
 const result=await enrichKma(point,weather,{serviceKey:'secret',now,fetcher:async()=>{throw Error('secret');}});
 assert.deepEqual(result,weather);assert.equal(result.kmaUsed,undefined);
});
test('grid issue cache excludes credentials and avoids duplicate provider requests',async()=>{
 const store=new Map();let requests=0;
 const cache={match:async key=>store.get(key.url)?.clone(),put:async(key,value)=>{assert.doesNotMatch(key.url,/secret|serviceKey/);store.set(key.url,value.clone());}};
 const config={serviceKey:'secret',now,origin:'https://example.test',cache,fetcher:async url=>{requests++;return responseFor(url);}};
 await enrichKma(point,weather,config);await enrichKma(point,weather,config);assert.equal(requests,3);
});
