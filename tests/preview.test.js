import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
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

test('City preview fetches only the matching background and reuses it',async()=>{
 const fixture={timezone:'UTC',current:{time:'2026-11-29T01:00',temperature_2m:8,weather_code:73,is_day:0},daily:{time:['2026-11-29','2026-11-30','2026-12-01']}};
 const fetcher=async()=>Response.json(fixture);
 const artwork=[];
 const artworkFetcher=async url=>{
   artwork.push(url);
   const webp=Buffer.from('UklGRh4AAABXRUJQVlA4TBEAAAAvAAAAAAfQ//73v/+BiOh/AAA=','base64');
   return new Response(webp,{headers:{'content-type':'image/webp'}});
 };
 const values={lat:47,lon:47,name:'Example',style:'city',eclipse:'off',animated:false};
 const first=await localPreview(values,{fetcher,artworkFetcher});
 const second=await localPreview({...values,theme:'dark'},{fetcher,artworkFetcher});
 assert.deepEqual(artwork.map(url=>url.split('/').pop()),['07_snow-night.webp']);
 for(const {svg} of [first,second]){
   assert.match(svg,/data-style="city" data-background="snow-night"/);
   assert.match(svg,/data:image\/webp;base64,/);
   assert.doesNotMatch(svg,/data-eclipse|@keyframes/);
 }
});

test('City renders the weather card when its artwork is unavailable',async()=>{
 const artworkFetcher=async()=>new Response(null,{status:404});
 const fetcher=async()=>new Response(null,{status:503});
 const {svg}=await localPreview({lat:48,lon:48,style:'city'},{fetcher,artworkFetcher});
 assert.match(svg,/18\.0°C/);
 assert.doesNotMatch(svg,/data-style="city"|<image/);
});

test('City sky renders the sun and eight distinct lunar phases on clear scenes',()=>{
 const png='data:image/webp;base64,UklGRh4AAABXRUJQVlA4TBEAAAAvAAAAAAfQ//73v/+BiOh/AAA=';
 const engine=createPreviewEngine({},Object.fromEntries(['clear-day','clear-night','overcast-day','dust','partly-cloudy-day'].map(key=>[key,png])));
 const options=engine.parseOptions(new URLSearchParams('lat=0&lon=0&style=city&animated=false'));
 const weather=sampleWeather();
 const names=['new','waxing-crescent','first-quarter','waxing-gibbous','full','waning-gibbous','last-quarter','waning-crescent'];
 const render=(code,day,phase,scene='auto')=>engine.renderWeather({...options,scene},{...weather,code,day},new Date('2026-11-29T00:00:00Z'),{phase,event:null});
 assert.match(render(0,true,0),/data-city-celestial="sun"/);
 assert.match(render(2,true,0),/data-city-celestial="sun"/);
 for(const [i,name] of names.entries()){
   const svg=render(0,false,i/8);
   assert.ok(svg.includes('data-moon-phase="'+name+'"'));
   assert.equal(svg.includes('id="city-moon-lit"'),i!==0);
 }
 assert.doesNotMatch(render(0,false,null),/data-city-celestial/);
 assert.doesNotMatch(render(3,true,0),/data-city-celestial/);
 assert.doesNotMatch(render(0,true,0,'dust'),/data-city-celestial/);
});

test('City eclipse preview selects the clear scene and its sprite while retaining weather data',async()=>{
 const date=new Date('2026-11-29T01:00:00Z');
 const fixture={timezone:'UTC',current:{time:'2026-11-29T01:00',temperature_2m:8,weather_code:73,is_day:0},daily:{time:['2026-11-29','2026-11-30','2026-12-01']}};
 const requests=[];
 const artworkFetcher=async url=>{
   const path=new URL(url).pathname.split('/assets/')[1];
   requests.push(path);
   return new Response(await readFile(new URL('../assets/'+path,import.meta.url)));
 };
 const {svg}=await localPreview({lat:49,lon:49,style:'city',eclipse:'solar-diamond-out',scene:'dust'},{
   fetcher:async()=>Response.json(fixture),artworkFetcher,date
 });
 assert.deepEqual(requests,['city/backgrounds/00_clear-day.webp','city/eclipse/solar-diamond.png']);
 assert.match(svg,/data-background="clear-day" data-eclipse="solar-diamond-out" data-eclipse-mode="preview"/);
 assert.match(svg,/data-city-celestial="eclipse".*?transform="scale\(-1 1\)" href="data:image\/png;base64,/);
 assert.match(svg,/Diamond ring · Preview/);
 assert.match(svg,/8\.0°C/);
});

test('City labels an automatic eclipse when clouds hide the sprite',()=>{
 const asset='data:image/webp;base64,background';
 const engine=createPreviewEngine({},{'overcast-night':asset,'clear-night':asset,'lunar-total.png':'data:image/png;base64,eclipse'});
 const options=engine.parseOptions(new URLSearchParams('lat=0&lon=0&style=city'));
 const weather={...sampleWeather(),day:false,code:3};
 const astro={phase:.5,event:{kind:'lunar-total',preview:false,visible:true}};
 const clouded=engine.renderWeather(options,weather,new Date(),astro);
 assert.match(clouded,/data-eclipse-mode="auto"/);
 assert.match(clouded,/Total lunar eclipse/);
 assert.doesNotMatch(clouded,/data-city-celestial="eclipse"/);
 const clear=engine.renderWeather(options,{...weather,code:0},new Date(),astro);
 assert.match(clear,/data-city-celestial="eclipse"/);
});
