import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {searchPlaces,searchCandidates} from '../docs/location.js';
import {localPreview} from '../docs/preview.js';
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
function sampleWeather(date=new Date()){
 const dates=Array.from({length:2},(_,i)=>new Date(date.getTime()+i*86400000).toISOString().slice(0,10));
 return {temperature:18,apparent:17,humidity:60,code:1,day:true,time:dates[0]+'T12:00',timezone:'UTC',utcOffsetSeconds:0,wind:2,direction:90,uv:3,air:{pm10:12,pm25:6},sunrise:'06:30',sunset:'18:30',days:dates.map((d,i)=>({date:d,code:i%2,high:21+i%3,low:12+i%2,rain:10})),hours:Array.from({length:24},(_,i)=>({time:new Date(Date.parse(dates[0]+'T12:00Z')+ (i+1)*3600000).toISOString().slice(0,16),temperature:18+i%4,code:1,rain:10,day:i<5||i>=17}))};
}

test('browser renderer responds to layout, palette and forecast settings',()=>{
 const engine=createPreviewEngine();
 const w=sampleWeather(new Date('2026-11-29T00:00:00Z'));
 const render=query=>engine.renderWeather(engine.parseOptions(new URLSearchParams('lat=0&lon=0&name=서울&lang=ko&'+query)),w);
 const compact=render('layout=compact&theme=custom&bg=%23112233&fg=%23FFFFFF&accent=%23ABCDEF');
 assert.match(compact,/height="178"/);assert.match(compact,/#112233/);assert.match(compact,/서울/);assert.doesNotMatch(compact,/시간별 예보/);
 const extended=render('layout=extended');assert.match(extended,/height="648"/);assert.match(extended,/시간별 예보/);
});
test('standalone preview caches real weather and retries failed requests',async()=>{
 const fixture={timezone:'UTC',current:{time:'2026-11-29T01:00',temperature_2m:8,weather_code:0,is_day:1},daily:{time:['2026-11-29','2026-11-30','2026-12-01']}};
 let calls=0;
 const fetcher=async url=>{calls++;return Response.json(url.hostname.startsWith('air-quality')?{current:{pm10:10}}:fixture);};
 const values={lat:45,lon:45,name:'Example',style:'classic'};
 const first=await localPreview(values,{fetcher});
 const next=await localPreview({...values,layout:'compact',theme:'dark'},{fetcher});
 assert.match(first.svg,/8\.0°/);assert.equal(calls,2);
 assert.notEqual(first.svg,next.svg);assert.match(next.svg,/height="178"/);
 const retryValues={...values,lat:46};
 await assert.rejects(localPreview(retryValues,{fetcher:async()=>new Response('',{status:503})}),/Weather provider unavailable/);
 assert.match((await localPreview(retryValues,{fetcher})).svg,/8\.0°/);
});

test('City preview fetches only the matching background and reuses it',async()=>{
 const fixture={timezone:'UTC',current:{time:'2026-11-29T01:00',temperature_2m:8,weather_code:73,is_day:0},daily:{time:['2026-11-29','2026-11-30','2026-12-01']}};
 const fetcher=async()=>Response.json(fixture);
 const artwork=[];
 const artworkFetcher=async url=>{
   artwork.push(String(url));
   const path=new URL(url).pathname.split('/assets/')[1];
   if(path.startsWith('city/layers/'))return new Response(await readFile(new URL('../assets/'+path,import.meta.url)));
   const webp=Buffer.from('UklGRh4AAABXRUJQVlA4TBEAAAAvAAAAAAfQ//73v/+BiOh/AAA=','base64');
   return new Response(webp,{headers:{'content-type':'image/webp'}});
 };
 const values={lat:47,lon:47,name:'Example',style:'city',eclipse:'off',animated:false};
 const first=await localPreview(values,{fetcher,artworkFetcher});
 const second=await localPreview({...values,theme:'dark'},{fetcher,artworkFetcher});
 assert.deepEqual(artwork.filter(url=>!url.includes('/layers/')).map(url=>url.split('/').pop()),['07_snow-night.webp']);
 assert.equal(artwork.filter(url=>url.includes('/layers/')).length,2);
 for(const {svg} of [first,second]){
   assert.match(svg,/data-style="city" data-background="snow-night"/);
   assert.match(svg,/data-city-renderer="layered"/);
   assert.match(svg,/data:image\/webp;base64,/);
   assert.doesNotMatch(svg,/data-eclipse|@keyframes/);
 }
});

test('City renders the weather card when its artwork is unavailable',async()=>{
 const artworkFetcher=async()=>new Response(null,{status:404});
 const fixture={timezone:'UTC',current:{time:'2026-11-29T01:00',temperature_2m:8,weather_code:0,is_day:0},daily:{time:['2026-11-29','2026-11-30']}};
 const fetcher=async()=>Response.json(fixture);
 const {svg}=await localPreview({lat:48,lon:48,style:'city'},{fetcher,artworkFetcher});
 assert.match(svg,/8\.0°/);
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
   assert.equal(svg.includes('id="city-moon-lit"'),i!==0&&i!==4);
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
 assert.deepEqual(requests.filter(path=>!path.includes('/layers/')),['city/backgrounds/00_clear-day.webp','city/eclipse/solar-diamond.png']);
 assert.equal(requests.filter(path=>path.includes('/layers/')).length,2);
 assert.match(svg,/data-background="clear-day" data-eclipse="solar-diamond-out" data-eclipse-mode="preview"/);
 assert.match(svg,/data-city-celestial="eclipse".*?transform="scale\(-1 1\)" href="data:image\/png;base64,/);
 assert.match(svg,/Diamond ring · Preview/);
 assert.match(svg,/8\.0°/);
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


test('City effect WebPs are transparent and within their declared limits',async()=>{
 const engine=createPreviewEngine();
 for(const [key,[name]] of Object.entries(engine.cityEffectFiles)){
   const bytes=await readFile(new URL('../assets/city/effects/'+name,import.meta.url));
   assert.equal(engine.isCityEffectWebP(bytes,key),true,name);
   assert.equal(engine.isCityEffectWebP(bytes.subarray(0,20),key),false);
   const opaque=Buffer.from(bytes);opaque[20]&=~16;
   assert.equal(engine.isCityEffectWebP(opaque,key),false);
 }
});
test('City renderer embeds the selected WebP layers and preserves rain and snow',async()=>{
 const base=createPreviewEngine();
 const assets=Object.fromEntries(['clear-day','clear-night','overcast-day','overcast-night','fog','rain-day','snow-day','dust'].map(key=>[key,'data:image/webp;base64,background']));
 for(const [key,[name]] of Object.entries(base.cityEffectFiles))assets[key]='data:image/webp;base64,'+(await readFile(new URL('../assets/city/effects/'+name,import.meta.url))).toString('base64');
 const engine=createPreviewEngine({},assets);
 const options=engine.parseOptions(new URLSearchParams('lat=0&lon=0&style=city&eclipse=off'));
 const render=(code,override={},day=true)=>engine.renderWeather({...options,...override},{...sampleWeather(),day,code},new Date(),{phase:.5,event:null});
 for(const [day,variant] of [[true,'day'],[false,'night']]){
   assert.doesNotMatch(render(0,{},day),/data-city-effect="clouds"|data-city-artwork="cloud-/);
   for(const code of [1,2,3]){
     const svg=render(code,{},day);
     const artwork=[...svg.matchAll(/data-city-artwork="(cloud-[^"]+)"/g)].map(match=>match[1]);
     const pair=['cloud-wispy-'+variant,'cloud-soft-'+variant];
     assert.deepEqual(artwork,code===1?pair:code===2?[...pair,...pair]:[]);
   }
 }
 const fog=render(45);assert.match(fog,/data-city-artwork="fog-ribbon"/);assert.match(fog,/data-city-effect="fog"[^>]*opacity=".96"/);
 assert.doesNotMatch(fog,/@keyframes city-fog\{[^}]*opacity:0/);
 const thunder=render(95);assert.match(thunder,/data-city-artwork="lightning"/);assert.match(thunder,/data-city-effect="rain"/);
 assert.equal((thunder.match(/data-city-artwork="lightning"/g)||[]).length,1);
 assert.match(render(61),/data-city-effect="rain"/);assert.match(render(73),/data-city-effect="snow"/);
 for(const svg of [render(2,{animated:false}),render(2,{motion:[]}),render(45,{scene:'dust'})])assert.doesNotMatch(svg,/data-city-motion|data-city-artwork/);
 const w={...sampleWeather(),day:true,code:2};
 const fallbackEngine=createPreviewEngine({}, {'overcast-day':'data:image/webp;base64,background'});
 assert.match(fallbackEngine.renderWeather(options,w,new Date(),{phase:0,event:null}),/data-city-effect="clouds"/);
});
test('City browser preview requests and caches only relevant effect WebPs',async()=>{
 const fixture={timezone:'UTC',current:{time:'2026-11-29T12:00',temperature_2m:8,weather_code:95,is_day:1},daily:{time:['2026-11-29','2026-11-30','2026-12-01']}};
 const requested=[];
 const artworkFetcher=async url=>{
   const path=new URL(url).pathname.split('/assets/')[1];requested.push(path);
   return new Response(await readFile(new URL('../assets/'+path,import.meta.url)));
 };
 const fetcher=async()=>Response.json(fixture);
 const values={lat:50,lon:50,style:'city',eclipse:'off',animated:true};
 const first=await localPreview(values,{fetcher,artworkFetcher});
 const next=await localPreview({...values,theme:'dark'},{fetcher,artworkFetcher});
 assert.deepEqual(requested.filter(path=>!path.includes('/layers/')),['city/backgrounds/04_rain-day.webp','city/effects/lightning.webp']);
 assert.equal(requested.filter(path=>path.includes('/layers/')).length,2);
 for(const {svg} of [first,next]){assert.match(svg,/data-city-artwork="lightning"/);assert.match(svg,/data-city-effect="rain"/);}
 const still=await localPreview({...values,animated:false},{fetcher,artworkFetcher});
 assert.doesNotMatch(still.svg,/data-city-motion/);
 assert.equal(requested.length,4);
 for(const [lat,code,day,variant] of [[52,0,1,'day'],[53,2,1,'day'],[54,3,0,'night']]){
   requested.length=0;
   const fetcher=async()=>Response.json({...fixture,current:{...fixture.current,weather_code:code,is_day:day}});
   const {svg}=await localPreview({...values,lat},{fetcher,artworkFetcher});
   const effects=requested.filter(path=>path.includes('/effects/')).sort();
   assert.deepEqual(effects,code===0||code===3?[]:['city/effects/cloud-soft-'+variant+'.webp','city/effects/cloud-wispy-'+variant+'.webp']);
   assert.equal(svg.includes('data-city-effect="clouds"'),code===1||code===2);
 }
});


test('image switch removes decorative scene and asset loading while retaining all weather data',async()=>{
 const values={lat:51,lon:51,style:'city',images:false,eclipse:'solar-total',lang:'ko'};
 const fixture={timezone:'UTC',current:{time:'2026-11-29T18:00',temperature_2m:8,weather_code:0,is_day:0},daily:{time:['2026-11-29','2026-11-30','2026-12-01'],weather_code:[0,0,0]}};
 const fetcher=async()=>Response.json(fixture);
 for(const style of ['city','pixel','classic']){
   const {svg}=await localPreview({...values,style},{fetcher,artworkFetcher:()=>assert.fail('Artwork must not be requested with images off')});
   assert.doesNotMatch(svg,/<image\b|data-style="city"|data-style="pixel"|data-city-stars|@keyframes|개기일식/);
   assert.match(svg,/8\.0°/);assert.match(svg,/체감온도/);assert.match(svg,/Open-Meteo/);
 }
});
test('City twinkles only on clear nights and respects existing motion preferences',()=>{
 const asset='data:image/webp;base64,background';
 const engine=createPreviewEngine({},Object.fromEntries(['clear-night','clear-day','overcast-night','rain-night','fog','dust'].map(key=>[key,asset])));
 const o=engine.parseOptions(new URLSearchParams('lat=0&lon=0&style=city&eclipse=off'));
 const w={...sampleWeather(),day:false,code:0};
 const render=(options={},weather={})=>engine.renderWeather({...o,...options},{...w,...weather},new Date(),{phase:.5,event:null});
 const svg=render();
 assert.equal((svg.match(/class="city-star"/g)||[]).length,43);
 assert.match(svg,/data-city-polaris="" fill="#cce9ff"/);
 assert.match(svg,/@keyframes city-star-twinkle/);
 assert.match(svg,/prefers-reduced-motion:reduce\)\{\.city-star\{animation:none!important/);
 assert.match(svg,/data-city-celestial="moon"/);
 for(const other of [render({animated:false}),render({motion:['clouds']}),render({scene:'dust'}),render({images:false}),render({}, {day:true}),render({}, {code:3}),render({}, {code:61})])assert.doesNotMatch(other,/data-city-stars/);
});

test('City uses clear twilight artwork only within local sunrise and sunset windows',()=>{
 const asset='data:image/webp;base64,background';
 const engine=createPreviewEngine({},Object.fromEntries(['clear-day','clear-night','clear-dawn','clear-dusk','rain-night'].map(key=>[key,asset])));
 const o=engine.parseOptions(new URLSearchParams('lat=36.625&lon=127.461&style=city&eclipse=off'));
 const weather={...sampleWeather(new Date('2026-11-29T00:00Z')),timezone:'Asia/Seoul',code:0,day:false,sunrise:'07:21',sunset:'17:15'};
 for(const [time,key,w] of [['06:50','clear-night',weather],['06:51','clear-dawn',weather],['07:20','clear-dawn',weather],['07:21','clear-day',{...weather,day:true}],['17:14','clear-day',{...weather,day:true}],['17:15','clear-dusk',weather],['17:44','clear-dusk',weather],['17:45','clear-night',weather],['17:25','rain-night',{...weather,code:61}]]){
   const svg=engine.renderWeather(o,w,new Date('2026-11-29T'+time+':00+09:00'),{phase:.5,event:null});
   assert.ok(svg.includes('data-background="'+key+'"'),time+' '+key);
   if(key==='clear-dawn'||key==='clear-dusk')assert.doesNotMatch(svg,/data-city-stars|data-city-celestial/);
 }
});

test('City uses the full-moon texture and varies the shadow within a single phase',()=>{
 const background='data:image/webp;base64,YQ==', moon='data:image/webp;base64,Yg==';
 const engine=createPreviewEngine({}, {'clear-night':background,'moon-full':moon});
 const options=engine.parseOptions(new URLSearchParams('lat=0&lon=0&style=city&animated=false'));
 const weather={...sampleWeather(),code:0,day:false};
 const render=illumination=>engine.renderWeather(options,weather,new Date('2026-11-29T12:00:00Z'),{phase:.68,illumination,event:null});
 const first=render(.7),second=render(.71);
 assert.equal(first.split(moon).length-1,1);
 assert.equal((first.match(/href="#city-moon-disc"/g)??[]).length,2);
 assert.match(first,/data-moon-illumination="0.7000"/);
 assert.match(second,/data-moon-illumination="0.7100"/);
 const shape=svg=>svg.match(/id="city-moon-lit"><path d="([^"]+)/)[1];
 assert.notEqual(shape(first),shape(second));
});

test('City meteors appear only around a listed maximum on animated clear nights',()=>{
 const engine=createPreviewEngine({}, {'clear-night':'night','clear-day':'day','overcast-night':'cloudy'});
 const options=engine.parseOptions(new URLSearchParams('lat=0&lon=0&style=city'));
 const weather={...sampleWeather(),day:false,code:0};
 const render=(date,opts={},conditions={})=>engine.renderWeather({...options,...opts},{...weather,...conditions},new Date(date),{phase:.5,event:null});
 const date='2026-12-14T14:00:00Z';
 const svg=render(date);
 assert.equal((svg.match(/data-city-meteor/g)??[]).length,1);
 assert.match(svg,/prefers-reduced-motion:reduce\)\{\.city-meteor\{display:none/);
 assert.match(render('2026-12-15T14:00:00Z'),/data-city-meteor/);
 for(const off of [render('2026-12-15T14:00:01Z'),render(date,{animated:false}),render(date,{motion:['clouds']}),render(date,{}, {day:true}),render(date,{}, {code:3})]){
   assert.doesNotMatch(off,/data-city-meteor/);
 }
});

test('City banner shares real-time celestial path, original moon texture, and stars above its shade',()=>{
 const moon='data:image/webp;base64,Yg==';
 const engine=createPreviewEngine({}, {'clear-night':'data:image/webp;base64,YQ==','clear-day':'data:image/webp;base64,YQ==','moon-full':moon});
 const o=engine.parseOptions(new URLSearchParams('lat=0&lon=0&style=city&eclipse=off'));
 const w={...sampleWeather(new Date('2026-12-01T00:00:00Z')),code:0,day:false,sunrise:'06:00',sunset:'18:00',timezone:'UTC',days:[]};
 const night=(clock,illumination,opts=o)=>engine.renderWeather(opts,w,new Date('2026-12-01T'+clock+'Z'),{phase:.68,illumination,event:null});
 const a=night('21:00:00',.70),b=night('21:00:00',.82),c=night('23:00:00',.70);
 assert.match(a,/data-celestial-position="0.250"/);
 assert.match(a,/animation:celestial-arc 32400\.00s linear forwards/);
 assert.match(c,/data-celestial-position="0.417"/);
 assert.match(b,/data-moon-illumination="0.8200"/);
 assert.match(a,/data-moon-illumination="0.7000"/);
 assert.notEqual(a.match(/id="city-moon-lit"><path d="([^"]+)/)[1],b.match(/id="city-moon-lit"><path d="([^"]+)/)[1]);
 assert.equal(a.split(moon).length-1,1);
 assert.equal((a.match(/class="city-star"/g)||[]).length,43);
 assert.ok(a.indexOf('id="city-banner-shade"')<a.indexOf('data-city-stars'));
 assert.ok(a.indexOf('id="city-banner-shade"')<a.indexOf('data-city-celestial="moon"'));
 assert.doesNotMatch(night('21:00:00',.70,{...o,animated:false}),/@keyframes|data-city-stars/);
 const daytime=engine.renderWeather(o,{...w,day:true},new Date('2026-12-01T12:00:00Z'),{phase:.68,illumination:.70,event:null});
 assert.match(daytime,/data-city-celestial="sun"/);
 assert.match(daytime,/data-celestial-position="0.500"/);
 assert.match(daytime,/animation:celestial-arc 21600\.00s linear forwards/);
 assert.doesNotMatch(daytime,/data-city-stars/);
});
test('browser preview estimates continuous illumination rather than selecting a fixed phase sprite',()=>{
 const engine=createPreviewEngine();
 const a=engine.getAstronomy({eclipse:'off'},new Date('2026-12-01T01:00:00Z'));
 const b=engine.getAstronomy({eclipse:'off'},new Date('2026-12-01T02:00:00Z'));
 assert.ok(a.illumination>=0&&a.illumination<=1);
 assert.notEqual(a.illumination,b.illumination);
});

test('browser forecast uses the shared umbrella PNG and preserves it with scene images disabled',async()=>{
 const fixture={timezone:'UTC',current:{time:'2026-11-29T01:00',temperature_2m:8,weather_code:0,is_day:1},daily:{time:['2026-11-29','2026-11-30']},hourly:{time:['2026-11-29T02:00'],temperature_2m:[8],weather_code:[0],precipitation_probability:[40],is_day:[1]}};
 const calls=[];
 const forecastArtworkFetcher=async url=>{
   calls.push(url.pathname);
   return new Response(await readFile(new URL('../docs/assets/widget/umbrella-negative.png',import.meta.url)));
 };
 const {svg}=await localPreview({lat:43,lon:43,style:'classic',images:false,unit:'f',sections:'hourly'},{fetcher:async()=>Response.json(fixture),forecastArtworkFetcher});
 assert.equal(calls.length,1);
 assert.ok(calls[0].endsWith('/assets/widget/umbrella-negative.png'));
 assert.match(svg,/46\.4°/);
 assert.doesNotMatch(svg,/°C|°F/);
 assert.match(svg,/id="umbrella-mask"[^>]*><image width="12" height="12" href="data:image\/png;base64,/);
 assert.match(svg,/href="#asset-umbrella"/);
 assert.match(svg,/>40%<\/text>/);
});

test('preview advanced daily styles render tooltip labels and preserve old two-day mode',()=>{
 const engine=createPreviewEngine();const w=sampleWeather(new Date('2026-11-29T00:00:00Z'));
 const o=engine.parseOptions(new URLSearchParams('lat=0&lon=0&dailyStyle=cards&dailyMode=split&hourStyle=flow&days=5&rainDisplay=always'));
 assert.equal(o.days,5);const svg=engine.renderWeather(o,w);assert.match(svg,/data-section="daily-forecast"/);assert.match(svg,/data-weather-tooltip=/);assert.doesNotMatch(svg,/data-section="tomorrow"/);
});

test('preview prefers shared Worker weather, reuses longer forecasts and handles older Workers',async()=>{
 const w=sampleWeather(),days=Array.from({length:5},(_,i)=>({...w.days[0],date:'2026-12-0'+(i+1)})),workerWeather={...w,days,kmaUsed:true,currentSource:'kma'};
 let calls=0;const fetcher=async url=>{calls++;assert.equal(url.pathname,'/weather.json');return Response.json({weather:workerWeather,stale:false});};
 const values={lat:12,lon:13,region:'1165000000',style:'classic',days:5,dailyStyle:'cards'};
 const first=await localPreview(values,{fetcher,workerOrigin:'https://worker.test'});assert.equal(first.source,'worker');assert.match(first.svg,/KMA/);
 const second=await localPreview({...values,days:3,theme:'dark'},{fetcher,workerOrigin:'https://worker.test'});assert.equal(second.source,'worker');assert.equal(calls,1);
 const oldWorker=async url=>url.hostname==='worker.test'?new Response('',{status:404}):Response.json(url.hostname.startsWith('air-quality')?{current:{pm10:10}}:{timezone:'UTC',current:{time:'2026-12-01T12:00',temperature_2m:8,weather_code:0,is_day:1},daily:{time:['2026-12-01','2026-12-02']}});
 assert.equal((await localPreview({...values,days:2},{fetcher:oldWorker,workerOrigin:'https://worker.test'})).source,'open-meteo');
 await assert.rejects(localPreview(values,{fetcher:async()=>new Response('',{status:429}),workerOrigin:'https://worker.test'}),/limit/);
});

test('preview loads only icons used by visible forecast sections and reuses them',async()=>{
 const w=sampleWeather(new Date('2026-12-01T00:00:00Z'));
 w.code=0;w.day=true;w.days[1].code=73;
 w.hours=w.hours.map(h=>({...h,code:61,rain:20}));
 const fetcher=async()=>Response.json({weather:w,stale:false});
 const calls=[];
 const forecastArtworkFetcher=async url=>{calls.push(url.pathname.split('/').pop());return new Response(await readFile(new URL('../docs/assets/'+(url.pathname.includes('/widget/')?'widget/':'weather/')+url.pathname.split('/').pop(),import.meta.url)));};
 const values={lat:31,lon:31,style:'classic',sections:'none'};
 const first=await localPreview(values,{fetcher,forecastArtworkFetcher,workerOrigin:'https://worker.test'});
 assert.deepEqual(calls,['sunny.png']);assert.match(first.svg,/id="weather-art-sunny"/);
 const next=await localPreview({...values,sections:'daily,hourly'},{fetcher,forecastArtworkFetcher,workerOrigin:'https://worker.test'});
 assert.deepEqual(new Set(calls),new Set(['sunny.png','rain.png','snow.png','umbrella-negative.png']));assert.equal(calls.length,4);assert.match(next.svg,/id="weather-art-snow"/);
 await localPreview({...values,sections:'daily,hourly',theme:'dark'},{fetcher,forecastArtworkFetcher,workerOrigin:'https://worker.test'});assert.equal(calls.length,4);
});
test('asset requirements match rendered icons and umbrella across forecast modes',()=>{
 const base=createPreviewEngine(),w=sampleWeather(new Date('2026-12-01T00:00:00Z'));
 w.days=w.days.map(d=>({...d,am:{code:73,rain:80},pm:{code:61,rain:20}}));
 const keys=['sunny','night','partly','partly-night','mostly','mostly-night','cloudy','fog','fog-night','rain','showers','showers-night','snow','sleet','thunder'];
 const assets=Object.fromEntries(keys.map(k=>['weather-'+k,'data:image/png;base64,YQ==']));
 assets['icon-umbrella']='data:image/png;base64,Yg==';
 const engine=createPreviewEngine({},assets);
 for(const style of ['summary','cards','range','flow','horizon'])for(const mode of ['daily','split','am','pm'])for(const images of ['true','false'])for(const rain of ['auto','always','never']){
  const o=base.parseOptions(new URLSearchParams('lat=0&lon=0&style=classic&dailyStyle='+style+'&dailyMode='+mode+'&images='+images+'&rainDisplay='+rain));
  const svg=engine.renderWeather(o,w);
  const actual=new Set([...svg.matchAll(/href="#weather-art-([a-z-]+)"/g)].map(m=>m[1]));if(svg.includes('href="#asset-umbrella"'))actual.add('icon-umbrella');
  assert.deepEqual(new Set(base.forecastArtworkRequirements(o,w)),actual);
 }
});
