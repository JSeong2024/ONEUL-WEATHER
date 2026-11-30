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
function responseFor(url,overrides=null){
 const p=url.searchParams,common={baseDate:p.get('base_date'),baseTime:p.get('base_time'),nx:Number(p.get('nx')),ny:Number(p.get('ny'))};
 const obs=url.pathname.endsWith('getUltraSrtNcst'),near=url.pathname.endsWith('getUltraSrtFcst');
 const values=overrides??(obs?{T1H:'2.5',REH:'75',WSD:'2',VEC:'180',PTY:'0',RN1:'0'}:near?{T1H:'4.5',PTY:'0',SKY:'4',POP:'20'}:{TMP:'7',PTY:'0',SKY:'1',POP:'10',TMX:'12',TMN:'-2'});
 const rows=Object.entries(values).map(([category,value])=>({...common,category,...(obs?{obsrValue:value}:{fcstDate:'20261129',fcstTime:'1200',fcstValue:value})}));
 return Response.json({response:{header:{resultCode:'00'},body:{totalCount:rows.length,items:{item:rows}}}});
}
test('KMA enriches current and forecast data without losing complementary metrics',async()=>{
 const calls=[];const result=await enrichKma(point,weather,{now,serviceKey:'test+/=',fetcher:async url=>{calls.push(url);assert.equal(url.searchParams.get('serviceKey'),'test+/=');assert.equal(url.hostname,'apis.data.go.kr');return responseFor(url);}});
 assert.equal(calls.length,3);assert.equal(result.temperature,2.5);assert.equal(result.humidity,75);
 assert.equal(result.apparent.toFixed(1),'-1.1');
 assert.deepEqual(result.apparentSource,{provider:'kma',observedAt:'2026-11-29T11:00',derived:true});
 assert.equal(result.currentSource,'kma');assert.equal(result.kmaUsed,true);assert.equal(result.time,'2026-11-29T11:00');
 assert.equal(result.hours[0].temperature,4.5);assert.equal(result.hours[0].code,3);assert.equal(result.hours[0].rain,20);
 assert.equal(result.days[0].high,12);assert.equal(result.days[0].low,-2);assert.equal(result.air,weather.air);assert.equal(weather.temperature,5);
 assert.equal(updateMetadata(result,now).stale,false);
 const svg=renderWeather(parseOptions(new URLSearchParams('lat=36.625&lon=127.461&lang=ko')),result,now);
 assert.match(svg,/기상청 · Open-Meteo · CAMS ENSEMBLE/);assert.match(svg,/관측 시각/);assert.match(svg,/>최저<\/text>/);assert.match(svg,/>최고<\/text>/);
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

test('today uses the newest valid KMA issue for each extreme independently',async()=>{
 const now=new Date('2026-11-29T07:30:00Z');
 const villageCalls=[];
 const result=await enrichKma(point,weather,{now,serviceKey:'key',fetcher:async url=>{
   if(!url.pathname.endsWith('getVilageFcst'))return responseFor(url);
   const issue=url.searchParams.get('base_time');
   villageCalls.push(issue);
   const values={1400:{TMX:'9',TMP:'13'},1100:{TMN:'-999',TMX:'11'},'0800':{TMN:'-1',TMP:'99'},'0500':{TMN:'-2'}};
   return responseFor(url,values[issue]??{TMP:'6'});
 }});
 assert.deepEqual(villageCalls,['1400','1100','0800','0500','0200']);
 assert.equal(result.days[0].high,9);
 assert.deepEqual(result.days[0].highSource,{provider:'kma',issuedAt:'2026-11-29T14:00'});
 assert.equal(result.days[0].low,-1);
 assert.deepEqual(result.days[0].lowSource,{provider:'kma',issuedAt:'2026-11-29T08:00'});
 assert.equal(result.hours[0].temperature,4.5);
 assert.equal(result.days[1].low,0);
 assert.equal(weather.days[0].high,10);
});

test('missing KMA extreme retains Open-Meteo and incomplete observations hide the apparent temperature',async()=>{
 const forecast={...weather,days:weather.days.map(day=>({...day,highSource:{provider:'open-meteo'},lowSource:{provider:'open-meteo'}}))};
 const result=await enrichKma(point,forecast,{now,serviceKey:'key',fetcher:async url=>{
   if(url.pathname.endsWith('getUltraSrtNcst'))return responseFor(url,{T1H:'8.3',WSD:'1.6'});
   if(url.pathname.endsWith('getVilageFcst'))return responseFor(url,{TMN:'-1'});
   return responseFor(url);
 }});
 assert.equal(result.temperature,8.3);
 assert.equal(result.apparent,null);
 assert.equal(result.apparentSource,null);
 assert.equal(result.days[0].high,10);
 assert.deepEqual(result.days[0].highSource,{provider:'open-meteo'});
 assert.equal(result.days[0].low,-1);
});

test('KMA merges full-day hourly fields before recomputing the AM and PM forecast',async()=>{
 const hours=[{time:'2026-11-29T09:00',code:0,rain:0,temperature:5,day:true},{time:'2026-11-29T12:00',code:0,rain:0,temperature:6,day:true},{time:'2026-11-29T13:00',code:61,rain:60,temperature:7,day:true}];
 const input={...weather,forecastHours:hours,days:weather.days.map(d=>({...d,am:{code:0,rain:0},pm:{code:0,rain:0}}))};
 const result=await enrichKma(point,input,{now,serviceKey:'key',fetcher:async url=>url.pathname.endsWith('getUltraSrtFcst')?responseFor(url,{T1H:'4',PTY:'3',SKY:'4',POP:'30'}):responseFor(url)});
 assert.deepEqual(result.days[0].am,{code:0,rain:0});assert.deepEqual(result.days[0].pm,{code:73,rain:60});
 assert.equal(result.hours[0].code,73);assert.equal(input.forecastHours[1].code,0);
});

test('complete KMA outage skips historical issue retries',async()=>{
 let calls=0;const result=await enrichKma(point,weather,{now,serviceKey:'key',fetcher:async()=>{calls++;return new Response('',{status:503});}});
 assert.equal(calls,3);assert.deepEqual(result,weather);
});

test('concurrent requests for a shared Korean grid reuse the same three issue requests',async()=>{
 const calls=[];
 const config={serviceKey:'secret',now,fetcher:async url=>{calls.push(url.pathname);await Promise.resolve();return responseFor(url);}};
 const grid=gridCoordinates(point.lat,point.lon);
 const [a,b]=await Promise.all([enrichKma({...point,kmaGrid:grid},weather,config),enrichKma({...point,lat:point.lat+.001,kmaGrid:grid},weather,config)]);
 assert.equal(calls.length,3);assert.equal(a.kmaUsed,true);assert.equal(b.kmaUsed,true);
});
test('KMA previous-day observation does not replace the current model timestamp',async()=>{
 const midnight=new Date('2026-11-29T15:05Z');
 const input={...weather,time:'2026-11-30T00:00',days:[{date:'2026-11-30'},{date:'2026-12-01'}]};
 const out=await enrichKma(point,input,{now:midnight,serviceKey:'key',fetcher:async url=>responseFor(url)});
 assert.equal(out.time,input.time);assert.equal(out.temperature,input.temperature);assert.equal(out.currentSource,undefined);
});
