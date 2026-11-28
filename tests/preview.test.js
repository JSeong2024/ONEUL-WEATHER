import test from 'node:test';
import assert from 'node:assert/strict';
import {searchPlaces,searchCandidates} from '../docs/location.js';
import {localPreview,sampleWeather} from '../docs/preview.js';
import {createPreviewEngine} from '../docs/preview-engine.js';
test('short Korean names retry full and romanized aliases without dropping country',async()=>{
 const calls=[];
 const result=await searchPlaces('서울','KR','ko',async url=>{
   calls.push(url.searchParams.get('name'));
   assert.equal(url.searchParams.get('countryCode'),'KR');
   return Response.json({results:url.searchParams.get('name')==='Seoul'?[{name:'서울',latitude:37.566,longitude:126.978,country_code:'KR'}]:[]});
 });
 assert.deepEqual(calls,['서울','서울특별시','Seoul']);
 assert.equal(result[0].name,'서울');
 assert.ok(searchCandidates('청주','KR','ko').some(([name])=>name==='Cheongju'));
 assert.ok(searchCandidates('大阪','JP','ja').some(([name])=>name==='Osaka'));
});
test('search cancellation and country filtering are preserved',async()=>{
 const controller=new AbortController();controller.abort();
 await assert.rejects(searchPlaces('서울','KR','ko',()=>assert.fail('unexpected fetch'),controller.signal));
 const result=await searchPlaces('Seoul','KR','en',async()=>Response.json({results:[{name:'Other',latitude:0,longitude:0,country_code:'US'}]}));
 assert.deepEqual(result,[]);
});
test('browser renderer responds to layout, palette and forecast settings',()=>{
 const engine=createPreviewEngine();
 const w=sampleWeather(new Date('2026-11-29T00:00:00Z'));
 const render=query=>engine.renderWeather(engine.parseOptions(new URLSearchParams('lat=0&lon=0&name=서울&lang=ko&'+query)),w);
 const compact=render('layout=compact&theme=custom&bg=%23112233&fg=%23FFFFFF&accent=%23ABCDEF');
 assert.match(compact,/height="178"/);assert.match(compact,/#112233/);assert.match(compact,/서울/);assert.doesNotMatch(compact,/시간별 예보/);
 const extended=render('layout=extended');assert.match(extended,/height="810"/);assert.match(extended,/시간별 예보/);
});
test('standalone preview labels sample fallback and caches real weather for design changes',async()=>{
 const fixture={timezone:'UTC',current:{time:'2026-11-29T01:00',temperature_2m:8,weather_code:0,is_day:1},daily:{time:['2026-11-29','2026-11-30','2026-12-01']}};
 let calls=0;
 const fetcher=async url=>{calls++;return Response.json(url.hostname.startsWith('air-quality')?{current:{pm10:10}}:fixture);};
 const values={lat:45,lon:45,name:'Example',style:'classic'};
 const first=await localPreview(values,{fetcher});
 const next=await localPreview({...values,layout:'compact',theme:'dark'},{fetcher});
 assert.equal(first.sample,false);assert.equal(next.sample,false);assert.equal(calls,2);
 assert.notEqual(first.svg,next.svg);assert.match(next.svg,/height="178"/);
 const failed=await localPreview({...values,lat:46},{fetcher:async()=>new Response('',{status:503})});
 assert.equal(failed.sample,true);assert.match(failed.svg,/18\.0°C/);
});
