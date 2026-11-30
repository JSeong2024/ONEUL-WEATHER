// Controlled comparison, not a network or production latency benchmark.
import {performance} from 'node:perf_hooks';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {gzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
const roots=[process.argv[2],'.'];assert.ok(roots[0],'Pass the prepared baseline checkout');
const date=new Date('2026-12-01T03:00:00Z');
const dates=Array.from({length:5},(_,i)=>'2026-12-0'+(i+1));
const hours=Array.from({length:24},(_,i)=>({time:new Date(Date.UTC(2026,11,1,13+i)).toISOString().slice(0,16),temperature:8-i%5,code:i%2?61:0,rain:i%2?60:0,day:i<5}));
const w={temperature:8,apparent:6,humidity:50,wind:2,direction:90,uv:1,air:{pm10:20,pm25:10},sunrise:'07:30',sunset:'17:20',code:0,day:true,time:dates[0]+'T12:00',timezone:'Asia/Seoul',utcOffsetSeconds:32400,days:dates.map((date,i)=>({date,code:i%2?73:0,high:10-i,low:-3-i,rain:60,am:{code:0,rain:0},pm:{code:73,rain:100},sunrise:'07:30',sunset:'17:20'})),hours};
const cases=['style=city','style=classic','style=city&days=5&dailyStyle=cards&dailyMode=split&hourStyle=flow','style=classic&days=5&dailyStyle=cards&dailyMode=split&hourStyle=flow'];
const results=[];
for(const root of roots){
 const load=p=>import(pathToFileURL(resolve(root,p)).href);
 const {parseOptions}=await load('src/options.js'),{renderWeather}=await load('src/render.js'),{getAstronomy}=await load('src/astronomy.js'),{handle}=await load('src/index.js');
 const renderCases=cases.map(query=>{
  const o=parseOptions(new URLSearchParams('lat=37.506&lon=127.006&lang=ko&'+query));
  const astro=o.style==='city'?getAstronomy(o,date,true):null;
  const render=()=>renderWeather(o,w,date,astro);
  const svg=render();assert.match(svg,/<svg\b/);
  for(let i=0;i<15;i++)render();
  const samples=[];for(let i=0;i<5;i++){const start=performance.now();for(let j=0;j<40;j++)render();samples.push((performance.now()-start)/40);}
  samples.sort((a,b)=>a-b);
  return {query,bytes:Buffer.byteLength(svg),gzipBytes:gzipSync(svg).length,medianRenderMs:+samples[2].toFixed(3)};
 });
 let calls=0;const fixture={timezone:'Asia/Seoul',utc_offset_seconds:32400,current:{time:w.time,temperature_2m:8,is_day:1,weather_code:0},daily:{time:dates,weather_code:[0,1,2,3,0]}};
 const fetcher=async url=>{calls++;return Response.json(url.hostname.startsWith('air-quality')?{current:{pm10:20,pm2_5:10}}:fixture);};
 const store=new Map(),cache={match:async k=>store.get(k.url)?.clone(),put:async(k,r)=>{store.set(k.url,r.clone());}};
 for(const days of [5,3,2]){
  const r=await handle(new Request('https://bench.test/weather.svg?lat=0&lon=0&style=classic&days='+days+'&dailyStyle=cards'),{waitUntil:()=>{}},{fetcher,cache});
  assert.equal(r.status,200);
 }
 results.push({renderCases,providerCalls5to3to2:calls});
}
console.log('OPTIMIZATION_BENCHMARK '+JSON.stringify({baseline:results[0],candidate:results[1]}));
