import test from 'node:test';
import assert from 'node:assert/strict';
import {parseOptions} from '../src/options.js';
import {handle} from '../src/index.js';
import {condition,renderWeather} from '../src/render.js';
import {hasSprites,pixelIconIndex,spriteLayout} from '../src/sprites.js';
import {moonPhase,renderPixelScene,selectBackground} from '../src/pixel.js';
const fixture={timezone:'Asia/Seoul',current:{time:'2026-11-28T21:30',temperature_2m:8,relative_humidity_2m:45,apparent_temperature:6,is_day:0,weather_code:0},daily:{time:['2026-11-28','2026-11-29','2026-11-30'],weather_code:[0,3,71],temperature_2m_max:[12,10,5],temperature_2m_min:[-2,-1,-4],precipitation_probability_max:[0,10,80]}};
const req=(query='',path='/weather.svg')=>new Request('https://example.test'+path+(query?'?'+query:''));
const stub=async url=>{if(url.hostname==='air-quality-api.open-meteo.com')return Response.json({current:{time:fixture.current.time,pm10:15,pm2_5:8}});assert.equal(url.hostname,'api.open-meteo.com');assert.equal(url.searchParams.get('timezone'),'auto');return Response.json(fixture);};
const opts={fetcher:stub,cache:null};
test('coordinates, defaults, rounding and zero',()=>{assert.deepEqual(parseOptions(new URLSearchParams('lat=0&lon=-122.12345')),{lat:0,lon:-122.123,name:'Selected region',lang:'en',unit:'c',theme:'auto',animated:true,images:true,style:'city',scene:'auto',eclipse:'auto',layout:'standard',days:2,hours:6,dailyStyle:'summary',dailyMode:'daily',hourStyle:'default',rainDisplay:'auto',titleSize:14,titleAlign:'left',showTitle:true,markerStyle:'auto',markerSize:16,solarEvents:true,sections:['details','daily','metrics','hourly'],motion:['celestial','clouds','precipitation','atmosphere'],bg:'#FFFFFF',fg:'#182435',accent:'#2763B8'});});
for(const q of ['','lat=&lon=1','lat=91&lon=0','lat=0&lon=181','lat=NaN&lon=1','lat=0&lon=0&lang=xx','lat=0&lat=1&lon=0','lat=0&lon=0&x=1','lat=0&lon=0&name=%00'])test('reject '+q,async()=>assert.equal((await handle(req(q),null,opts)).status,400));
test('localized SVG and escaping',async()=>{const r=await handle(req('lat=36.6&lon=127.5&lang=ko&name=%3Cscript%3E&unit=f&theme=dark'),null,opts);const s=await r.text();assert.equal(r.status,200);assert.match(r.headers.get('content-type'),/image\/svg/);assert.match(s,/46\.4°/);assert.match(s,/체감온도/);assert.match(s,/&lt;script&gt;/);assert.doesNotMatch(s,/<script>/);});
test('night, auto theme and unknown WMO',async()=>{const r=await handle(req('lat=0&lon=0'),null,opts);assert.match(await r.text(),/prefers-color-scheme:dark/);assert.equal(condition(999),-1);assert.equal(condition(86),6);});
test('provider outage is not cached',async()=>{const r=await handle(req('lat=0&lon=0'),null,{fetcher:async()=>new Response('',{status:429}),cache:null});assert.equal(r.status,503);assert.equal(r.headers.get('cache-control'),'no-store');});
test('data cache shared across display options',async()=>{let calls=0;const store=new Map(),cache={match:async k=>store.get(k.url)?.clone(),put:async(k,r)=>{store.set(k.url,r.clone());}};const deps={fetcher:async u=>{calls++;return stub(u);},cache};const ctx={waitUntil:()=>{}};await handle(req('lat=1&lon=2&name=A'),ctx,deps);await handle(req('lat=1&lon=2&name=B&theme=dark'),ctx,deps);assert.equal(calls,2);});
test('routes',async()=>{assert.equal((await handle(req('','/health'),null,opts)).status,200);assert.equal((await handle(req('','/missing'),null,opts)).status,404);assert.equal((await handle(new Request('https://example.test/weather.svg',{method:'POST'}),null,opts)).status,405);});

test('Korean forecast labels and dates',async()=>{const r=await handle(req('lat=36.625&lon=127.461&lang=ko&name='+encodeURIComponent('청주시 서원구')),null,opts);const s=await r.text();assert.equal(r.status,200);for(const label of ['청주시 서원구','체감온도','습도','강수','최고','최저','내일','기상 데이터 시각'])assert.ok(s.includes(label),label);});

test('animated rain and snow follow the actual weather code',async()=>{
  for(const [code,klass] of [[61,'rain-fall'],[71,'snow-fall'],[96,'bolt']]){
    const fetcher=async url=>url.hostname==='air-quality-api.open-meteo.com'?Response.json({current:{pm10:15,pm2_5:8}}):Response.json({...fixture,current:{...fixture.current,weather_code:code,rain:1}});
    const r=await handle(req('lat=0&lon=0&animated=true&style=classic'),null,{fetcher,cache:null});
    const s=await r.text();assert.equal(r.status,200);assert.ok(s.includes('class="'+klass+'"')||s.includes('class="'+klass+' '));
    assert.match(s,/prefers-reduced-motion/);
    const still=await handle(req('lat=0&lon=0&animated=false&style=classic'),null,{fetcher,cache:null});
    assert.doesNotMatch(await still.text(),/@keyframes/);
  }
});
test('extended forecast and optional air quality',async()=>{
  const fetcher=async url=>{
    if(url.hostname==='air-quality-api.open-meteo.com')return Response.json({current:{time:fixture.current.time,pm10:15,pm2_5:8}});
    assert.equal(url.searchParams.get('wind_speed_unit'),'ms');
    return Response.json({...fixture,current:{...fixture.current,temperature_2m:4.2,wind_speed_10m:1.6,wind_direction_10m:270,uv_index:2},daily:{...fixture.daily,sunrise:['2026-11-28T07:21'],sunset:['2026-11-28T17:15']},hourly:{time:['2026-11-28T22:00'],temperature_2m:[4],weather_code:[3],precipitation_probability:[20],is_day:[0]}});
  };
  const r=await handle(req('lat=0&lon=0&lang=ko'),null,{fetcher,cache:null});const s=await r.text();
  assert.equal(r.status,200);
  for(const v of ['4.2°','1.6 m/s','270°','좋음','8.0 µg/m³','07:21','17:15','22시','20%','CAMS ENSEMBLE'])assert.ok(s.includes(v),v);
  assert.ok(!s.includes('15.0 µg/m³'));
});
test('air quality failure preserves weather',async()=>{const r=await handle(req('lat=0&lon=0'),null,{fetcher:async u=>u.hostname==='air-quality-api.open-meteo.com'?new Response('',{status:503}):stub(u),cache:null});assert.equal(r.status,200);assert.match(await r.text(),/8\.0°/);});
test('invalid animation option',async()=>assert.equal((await handle(req('lat=0&lon=0&animated=yes'),null,opts)).status,400));

test('legacy Pixel links render City and retain all weather metrics',async()=>{
  const pixel=await handle(req('lat=0&lon=0&style=pixel&lang=ko'),null,opts);
  const classic=await handle(req('lat=0&lon=0&style=classic&lang=ko'),null,opts);
  assert.equal(pixel.status,200);assert.equal(classic.status,200);
  const p=await pixel.text(),c=await classic.text();
  assert.match(p,/data-style="city"/);assert.match(p,/<svg[^>]*height="634"/);
  assert.doesNotMatch(c,/data-style="pixel"/);
  assert.match(c,/height="412"/);
  for(const term of ['8.0°','습도','미세먼지','시간별 예보','기상 데이터 시각']){assert.ok(p.includes(term));assert.ok(c.includes(term));}
});
test('pixel scenes react to weather with bounded deterministic particles',()=>{
  const w={day:true,time:'2026-11-29T01:00',utcOffsetSeconds:32400,rainAmount:2,code:61};
  const rain=renderPixelScene(w,5,true);
  assert.equal(rain,renderPixelScene(w,5,true));assert.match(rain,/class="px-rain"/);
  assert.ok((rain.match(/class="px-rain"/g)??[]).length<=54);
  assert.match(renderPixelScene({...w,code:71,snowAmount:1},6,true),/class="px-snow"/);
  assert.match(renderPixelScene({...w,code:96},7,true),/class="px-hail"/);
  assert.match(renderPixelScene({...w,code:95},7,true),/class="px-bolt"/);
  assert.match(renderPixelScene(w,3,true),/class="px-fog"/);
  assert.doesNotMatch(renderPixelScene(w,5,false),/animation-delay|class="px-/);
});
test('lunar phase uses the supplied UTC offset',()=>{
  const phase=moonPhase('2000-01-07T03:14',32400);
  assert.ok(phase<0.00001);
  assert.ok(Math.abs(moonPhase('2000-01-21T12:36',0)-.5)<.001);
  assert.equal(moonPhase('invalid'),null);
  assert.equal(moonPhase('2026-11-29T01:00',null),null);
  assert.match(renderPixelScene({day:false,time:'2026-11-29T01:00',utcOffsetSeconds:32400,code:0},0,true),/data-moon-phase=/);
});
test('pixel static option and validation',async()=>{
  const r=await handle(req('lat=0&lon=0&style=pixel&animated=false'),null,opts);
  assert.equal(r.status,200);assert.doesNotMatch(await r.text(),/@keyframes/);
  assert.equal((await handle(req('lat=0&lon=0&style=unknown'),null,opts)).status,400);
});

test('PNG backgrounds are selected by weather and local daylight',()=>{
  for(const [kind,name] of [[0,'clear'],[1,'cloudy'],[2,'cloudy'],[3,'foggy'],[4,'rainy'],[5,'rainy'],[6,'snowy'],[7,'rainy'],[-1,'cloudy']]){
    for(const day of [true,false]){
      const w={day,code:0,time:'2026-11-29T01:00',utcOffsetSeconds:32400};
      const key=name+'_'+(day?'day':'night');
      assert.equal(selectBackground(w,kind),key);
      const svg=renderPixelScene(w,kind,false);
      assert.ok(svg.includes('data-background="'+key+'"'));assert.match(svg,/href="data:image\/png;base64,iVBORw0KGgo/);
    }
  }
  assert.equal(selectBackground({day:false},0,'dust'),'dust_night');
  assert.equal(selectBackground({day:true,air:{pm10:400}},0),'clear_day');
});
test('dust preview overrides the illustration only',async()=>{
  const r=await handle(req('lat=0&lon=0&style=city&scene=dust'),null,opts);
  assert.equal(r.status,200);const s=await r.text();assert.match(s,/data-background="dust"/);assert.match(s,/8\.0°/);
  assert.equal((await handle(req('lat=0&lon=0&scene=invalid'),null,opts)).status,400);
});

test('pixel icon mapping differentiates weather codes and local day/night',()=>{
  assert.equal(pixelIconIndex(0,true),0);assert.equal(pixelIconIndex(0,false),14);
  assert.equal(pixelIconIndex(2,true),2);assert.equal(pixelIconIndex(81),6);
  assert.equal(pixelIconIndex(82),7);assert.equal(pixelIconIndex(99),11);
  assert.equal(pixelIconIndex(999),-1);assert.equal(Object.keys(spriteLayout).length,11);
});
test('installed sprite pack renders reusable PNG sheets and static icons',{skip:!hasSprites},()=>{
  const o={...parseOptions(new URLSearchParams('lat=0&lon=0')),style:'pixel'};
  const s=renderWeather(o,{temperature:8,code:0,day:false,time:'2026-11-28T21:30',timezone:'Asia/Seoul',days:[],hours:[]},new Date('2026-11-28T12:30Z'),{phase:.5,event:null});
  assert.match(s,/data-sprite="weather_icons:14"/);
  assert.match(s,/id="px-icon-weather_icons"/);
  assert.equal((s.match(/id="px-icon-weather_icons"/g)||[]).length,1);
  assert.match(s,/px-scene-clip/);
  const storm=renderPixelScene({day:true,code:99,rainAmount:3,time:'2026-11-29T12:00',utcOffsetSeconds:32400},7,true);
  for(const term of ['data-sprite="hail_particles:','data-sprite="lightning:2"'])assert.ok(storm.includes(term),term);
  const still=renderPixelScene({day:true,code:61,rainAmount:1},5,false);
  assert.doesNotMatch(still,/animation-delay|class="px-/);
  assert.match(still,/data-sprite="rain_particles:/);
});

test('independent providers start before either response completes',async()=>{
  const pending=new Map();
  const fetcher=url=>new Promise(resolve=>pending.set(url.hostname,resolve));
  const task=handle(req('lat=0&lon=0'),null,{fetcher,cache:null});
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(pending.size,2);
  pending.get('api.open-meteo.com')(Response.json(fixture));
  pending.get('air-quality-api.open-meteo.com')(Response.json({current:{pm10:10,pm2_5:5}}));
  assert.equal((await task).status,200);
});
test('malformed cached data is replaced with fresh provider data',async()=>{
  let calls=0;
  const cache={match:async()=>Response.json({temperature:5,time:'broken'}),put:async()=>{}};
  const r=await handle(req('lat=0&lon=0'),{waitUntil:()=>{}},{cache,fetcher:async u=>{calls++;return stub(u);}});
  assert.equal(r.status,200);assert.equal(calls,2);assert.match(await r.text(),/8\.0°/);
});
test('optional cache failures cannot discard weather',async()=>{
  const cache={match:async()=>{throw Error('read');},put:()=>{throw Error('write');}};
  const r=await handle(req('lat=0&lon=0'),{waitUntil:()=>{}},{fetcher:stub,cache});
  assert.equal(r.status,200);
});
test('conditional SVG request returns 304 only for matching content',async()=>{
  const url=req('lat=0&lon=0&name=A&style=classic').url;
  const first=await handle(new Request(url),null,opts);
  const etag=first.headers.get('etag');
  assert.match(etag,/^"[a-f0-9]{64}"$/);
  const same=await handle(new Request(url,{headers:{'if-none-match':'W/'+etag}}),null,opts);
  assert.equal(same.status,304);assert.equal(await same.text(),'');
  const different=await handle(new Request(url.replace('name=A','name=B'),{headers:{'if-none-match':etag}}),null,opts);
  assert.equal(different.status,200);assert.notEqual(different.headers.get('etag'),etag);
});
test('air quality outages use short cache lifetime',async()=>{
  let ttl;
  const cache={match:async()=>undefined,put:async(k,r)=>{ttl=r.headers.get('cache-control');}};
  const r=await handle(req('lat=0&lon=0'),{waitUntil:()=>{}},{cache,fetcher:async u=>u.hostname==='air-quality-api.open-meteo.com'?new Response('',{status:503}):stub(u)});
  assert.equal(r.status,200);assert.equal(ttl,'public, max-age=60');assert.equal(r.headers.get('cache-control'),'public, max-age=60');
});
test('error and pixel styles omit unused Classic motion rules',async()=>{
  const error=await handle(req('lat=0&lon=0'),null,{fetcher:async()=>new Response('',{status:503}),cache:null});
  assert.doesNotMatch(await error.text(),/@keyframes/);
  const pixel=await handle(req('lat=0&lon=0&style=pixel'),null,opts);
  assert.doesNotMatch(await pixel.text(),/@keyframes spin\{/);
  const classic=await handle(req('lat=0&lon=0&style=classic'),null,opts);
  assert.doesNotMatch(await classic.text(),/@keyframes px-/);
});

test('water splash and ripple overlays are absent in every weather scene',async()=>{
  for(const code of [0,1,2,3,45,51,61,71,80,95,96,99,999])for(const day of [true,false])for(const animated of [true,false]){
    const weather={day,code,time:'2026-11-29T01:00',utcOffsetSeconds:32400,rainAmount:2,snowAmount:1};
    const svg=renderPixelScene(weather,condition(code),animated);
    assert.doesNotMatch(svg,/rain_splash|water_ripple|px-frame|px-water/);
    if(code===61&&animated)assert.match(svg,/class="px-rain"/);
    if(code===71&&animated)assert.match(svg,/class="px-snow"/);
  }
  const r=await handle(req('lat=0&lon=0&style=pixel'),null,opts);
  assert.equal(r.status,200);assert.doesNotMatch(await r.text(),/rain_splash|water_ripple|px-frame|px-water/);
});

test('showName=false hides the location from the SVG and title',async()=>{
  const response=await handle(req('lat=0&lon=0&style=classic&name=HiddenLocation&showName=false'),null,opts);
  assert.equal(response.status,200);
  const svg=await response.text();
  assert.doesNotMatch(svg,/HiddenLocation/);
  assert.match(svg,/8\.0°/);
});

test('normalized weather endpoint shares cache with SVG and larger forecasts',async()=>{
 const dates=Array.from({length:5},(_,i)=>'2026-12-0'+(i+1));
 const store=new Map(),cache={match:async k=>store.get(k.url)?.clone(),put:async(k,r)=>{store.set(k.url,r.clone());}};
 let calls=0;const fetcher=async u=>{calls++;return u.hostname.startsWith('air-quality')?Response.json({current:{pm10:10}}):Response.json({...fixture,current:{...fixture.current,time:dates[0]+'T12:00'},daily:{time:dates.slice(0,Number(u.searchParams.get('forecast_days')))}});};
 const deps={cache,fetcher},ctx={waitUntil:()=>{}};
 const big=await handle(req('lat=1&lon=2&days=5&dailyStyle=cards','/weather.json'),ctx,deps);
 assert.equal(big.status,200);assert.equal(big.headers.get('access-control-allow-origin'),'*');
 const data=await big.json();assert.equal(data.weather.days.length,5);assert.equal(data.weather.forecastHours,undefined);
 assert.equal((await handle(req('lat=1&lon=2&style=classic'),ctx,deps)).status,200);assert.equal(calls,2);
 assert.equal((await handle(req('lat=1&lon=2&days=3&dailyStyle=cards','/weather.json'),ctx,deps)).status,200);assert.equal(calls,2);
 assert.equal((await handle(req('lat=99&lon=2','/weather.json'),ctx,deps)).status,400);
 const denied=await handle(req('lat=1&lon=2','/weather.json'),ctx,{...deps,limiter:{limit:async()=>({success:false})}});assert.equal(denied.status,429);assert.equal(denied.headers.get('access-control-allow-origin'),'*');
});
test('concurrent cache misses share provider work and fallback is explicitly marked',async()=>{
 const store=new Map(),cache={match:async k=>store.get(k.url)?.clone(),put:async(k,r)=>{store.set(k.url,r.clone());}};
 let calls=0,fail=false;
 const fetcher=async u=>{calls++;await Promise.resolve();if(fail)return new Response('',{status:503});return stub(u);};
 const deps={cache,fetcher},ctx={waitUntil:()=>{}};
 const requests=await Promise.all([handle(req('lat=4&lon=5','/weather.json'),ctx,deps),handle(req('lat=4&lon=5&style=classic'),ctx,deps)]);
 assert.ok(requests.every(r=>r.status===200));assert.equal(calls,2);
 for(const key of store.keys())if(!key.includes('fallback=1'))store.delete(key);
 fail=true;
 const r=await handle(req('lat=4&lon=5','/weather.json'),ctx,deps);
 assert.equal(r.status,200);assert.equal((await r.json()).stale,true);
 const svg=await handle(req('lat=4&lon=5&lang=en'),ctx,deps);assert.equal(svg.headers.get('cache-control'),'no-store');assert.match(await svg.text(),/Last known weather/);
});

test('invalid calendar dates and out-of-range probabilities are handled without false zero rain',async()=>{
 const {summarizeHalf,validWeather}=await import('../src/weather.js');
 const base={temperature:8,time:'2026-12-01T12:00',timezone:'UTC',day:true,days:[{date:'2026-12-01'},{date:'2026-12-02'}],hours:[]};
 assert.ok(validWeather(base));assert.ok(!validWeather({...base,time:'2026-02-30T12:00'}));assert.ok(!validWeather({...base,time:'2026-12-01T24:00'}));assert.ok(!validWeather({...base,days:[base.days[0],base.days[0]]}));
 assert.deepEqual(summarizeHalf([{time:'2026-12-01T08:00',code:80,rain:-1},{time:'2026-12-01T09:00',code:73,rain:101}],'2026-12-01','am'),{code:73,rain:null});
});
test('concurrent budget checks are shared and JSON provider rate limits are explicit',async()=>{
 let checks=0,calls=0;
 const fetcher=async u=>{calls++;return stub(u);};
 const upstreamLimiter={limit:async()=>{checks++;await Promise.resolve();return {success:true};}};
 const deps={fetcher,cache:null,upstreamLimiter};
 const both=await Promise.all([handle(req('lat=20&lon=20','/weather.json'),null,deps),handle(req('lat=20&lon=20&style=classic'),null,deps)]);
 assert.ok(both.every(r=>r.status===200));assert.equal(checks,1);assert.equal(calls,2);
 const limited=await handle(req('lat=0&lon=0','/weather.json'),null,{cache:null,fetcher:async()=>new Response('',{status:429})});
 assert.equal(limited.status,429);assert.equal(limited.headers.get('access-control-allow-origin'),'*');
});
