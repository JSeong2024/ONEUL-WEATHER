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
test('layout presets use the compact tomorrow summary and support extended forecasts',()=>{
  const compact=render('layout=compact&style=classic'),standard=render('layout=standard&style=classic'),extended=render('layout=extended&style=classic');
  assert.equal(height(standard),412);assert.equal(height(compact),178);assert.equal(height(extended),634);
  assert.doesNotMatch(compact,/시간별 예보|미세먼지|내일/);
  assert.match(standard,/내일/);assert.doesNotMatch(standard,/12월 3일|>7시</);
  assert.match(extended,/내일/);assert.doesNotMatch(extended,/12월 3일/);assert.match(extended,/>23시</);
  assert.equal(height(render('layout=standard&style=pixel')),height(render('layout=standard&style=city')));
  assert.equal(height(render('layout=standard&style=city')),610);
});
test('explicit sections and forecast lengths override presets',()=>{
  for(const days of [2,3,5,7]){
    assert.equal(options('days='+days).days,2);
    assert.match(render('layout=compact&days='+days),/내일/);
  }
  const svg=render('style=classic&layout=extended&days=5&hours=12&sections=daily,hourly');
  assert.match(svg,/내일/);assert.doesNotMatch(svg,/12월 3일|체감온도|미세먼지|>13시</);
  assert.match(svg,/>12시</);assert.match(svg,/Open-Meteo/);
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
  for(const query of ['bg=red','fg=%23fff','accent=%23FFFFFF%3Cscript%3E','layout=large','days=6','hours=48','sections=invalid','motion=clouds,clouds'])assert.throws(()=>options(query));
});
test('provider requests two days and supports 24 hours across midnight',async()=>{
  const hourly=[dates[0]+'T23:00',...times.map(time=>dates[1]+time.slice(10))];
  const data={timezone:'Asia/Seoul',current:{time:dates[0]+'T23:15',temperature_2m:8,is_day:0,weather_code:0},daily:{time:dates.slice(0,2),weather_code:[2,61]},hourly:{time:hourly,temperature_2m:hourly.map(()=>8),weather_code:hourly.map(()=>0)}};
  const fetcher=async url=>{if(url.hostname.startsWith('air-quality'))return Response.json({current:{pm10:10}});assert.equal(url.searchParams.get('forecast_days'),'2');return Response.json(data);};
  const result=await getWeather(options('layout=extended'),fetcher);
  assert.equal(result.days.length,2);assert.equal(result.hours.length,24);assert.equal(result.hours[23].time,dates[1]+'T23:00');assert.equal(validWeather(result),true);assert.equal(validWeather(w),true);
});
test('today is in the current summary and tomorrow follows the hourly forecast',()=>{
  const weather={...w,days:[{...w.days[0],code:3},{...w.days[1],code:61,rain:60}]};
  const svg=renderWeather(options('style=classic&sections=details,daily,hourly,metrics'),weather);
  assert.equal((svg.match(/오늘 최저 \/ 최고/g)??[]).length,1);
  assert.match(svg,/내일<\/text><g[^>]*><title>비<\/title>/);
  assert.match(svg,/최저 <tspan class="tomorrow-low"[^>]*>1°<\/tspan>/);
  assert.match(svg,/최고 <tspan class="tomorrow-high"[^>]*>12°<\/tspan>/);
  assert.match(svg,/강수확률 <tspan class="tomorrow-rain"[^>]*>60%<\/tspan>/);
  assert.ok(svg.indexOf('시간별 예보')<svg.indexOf('내일'));
  assert.ok(svg.indexOf('내일')<svg.indexOf('초미세먼지'));
});
test('extra weather uses six equal tiles and independent daylight times',()=>{
  const weather={...w,sunrise:'07:24',sunset:'17:15'};
  const svg=renderWeather(options('style=classic&sections=metrics'),weather);
  const tiles=[...svg.matchAll(/data-metric="([^"]+)" transform="translate\((\d+) (\d+)\)"/g)];
  assert.deepEqual(tiles.map(([,key])=>key),['wind','direction','uv','pm25','sunrise','sunset']);
  assert.deepEqual(tiles.map(([, ,x,y])=>[x,y]),[['20','148'],['168','148'],['316','148'],['20','186'],['168','186'],['316','186']]);
  assert.equal((svg.match(/class="metric-tile" width="144" height="34"/g)??[]).length,6);
  assert.match(svg,/일출<\/text>[^>]*>07:24<\/text>/);
  assert.match(svg,/일몰<\/text>[^>]*>17:15<\/text>/);
  assert.match(svg,/>미세먼지<\/text>[^>]*>10\.0 µg\/m³<\/text>/);
  assert.doesNotMatch(render('style=classic&sections=none'),/data-metric=/);
  for(const [lang,label] of [['en','Sunrise'],['ja','日の出']]){
    const localized=renderWeather({...options('style=classic&sections=metrics'),lang},{...weather,sunrise:null});
    assert.match(localized,new RegExp(label+'</text>[^>]*>—</text>'));
  }
});
test('local rollover displays a purple tomorrow badge and purple later times in each locale',()=>{
  const weather={...w,time:'2026-12-31T22:00',days:[{...w.days[0],date:'2026-12-31'},{...w.days[1],date:'2027-01-01'}],
    hours:['2026-12-31T22:00','2026-12-31T23:00','2027-01-01T00:00','2027-01-01T01:00'].map((time,i)=>({...w.hours[0],time,rain:i===2?70:0}))};
  for(const [lang,expected] of Object.entries({ko:['23시','내일','1시'],en:['11 PM','Tomorrow','1 AM'],ja:['23時','明日','1時']})){
    const svg=renderWeather({...options('style=classic&theme=auto&sections=hourly'),lang},weather);
    assert.doesNotMatch(svg,/data-forecast-time="2026-12-31T22:00"/);
    assert.deepEqual([...svg.matchAll(/class="(muted|hour-date-text|hour-next)" font-size="11" font-weight="700">([^<]+)/g)].map(match=>match.slice(1)),[
      ['muted',expected[0]],['hour-date-text',expected[1]],['hour-next',expected[2]]
    ]);
    assert.equal((svg.match(/class="hour-date"/g)??[]).length,1);
    assert.match(svg,/\.hour-date\{fill:#7A59F1\}/);
    assert.match(svg,/\.hour-next\{fill:#7755F1\}/);
    assert.match(svg,/\.hour-next\{fill:#CCB9FF\}/);
    assert.match(svg,/>70%<\/text>/);
    assert.equal((svg.match(/>0%<\/text>/g)??[]).length,2);
  }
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

test('City banner embeds original forecast PNGs and does not repeat the current weather below the scene',()=>{
  const svg=render('style=city&animated=false&sections=details,daily,hourly,metrics');
  assert.match(svg,/data-style="city"/);
  assert.match(svg,/id="weather-art-sunny" width="64" height="64" href="data:image\/png;base64,/);
  assert.match(svg,/data-weather-art="sunny"/);
  assert.doesNotMatch(svg,/id="city-banner-shade"|id="city-reading-shade"/);
  assert.equal((svg.match(/8\.0°/g)??[]).length,2); // title and one visible reading
  assert.doesNotMatch(svg,/오늘 최저 \/ 최고/);
  assert.match(svg,/data-banner-group="metrics" data-placement="outside"/);
});

test('compact builder forecast counts are accepted by the Worker',()=>{
  for(const count of [4,5]){
    assert.equal(options('hours='+count).hours,count);
    const svg=render('style=city&hours='+count);
    assert.equal((svg.match(/data-forecast-time=/g)??[]).length,count);
  }
});

test('tomorrow summary has independent label and value colors and stays on one row in every language',()=>{
  for(const [lang,labels] of Object.entries({ko:['내일','최저','최고','강수확률'],en:['Tomorrow','Low','High','Rain chance'],ja:['明日','最低','最高','降水確率']})){
    const svg=renderWeather({...options('style=classic&theme=auto&sections=daily'),lang},w);
    const row=svg.match(/<g data-section="tomorrow">([\s\S]*?)<\/tspan><\/text><\/g>/)?.[1];
    assert.ok(row);
    for(const label of labels)assert.ok(row.includes(label),label);
    for(const key of ['day','condition','low','high','rain'])assert.ok(row.includes('class="tomorrow-'+key+'"'));
    const ys=[...row.matchAll(/<text x="[^"]+" y="([^"]+)"/g)].map(m=>m[1]);
    assert.equal(new Set(ys).size,1);
    assert.match(svg,/\.tomorrow-low\{fill:#07549C\}/);
    assert.match(svg,/\.tomorrow-high\{fill:#C04444\}/);
    assert.match(svg,/\.tomorrow-rain\{fill:#233B68\}/);
    assert.match(svg,/\.tomorrow-low\{fill:#83C8FF\}/);
  }
});

test('temperature glyphs and hourly umbrella artwork are consistent across units and themes',()=>{
  const weather={...w,hours:w.hours.map((h,i)=>({...h,rain:i===1?40:0}))};
  for(const style of ['classic','pixel','city'])for(const theme of ['light','dark','auto','custom'])for(const unit of ['c','f']){
    const svg=renderWeather(options('style='+style+'&theme='+theme+'&unit='+unit+'&sections=details,daily,hourly,metrics'),weather);
    assert.doesNotMatch(svg,/°C|°F|부가 날씨 정보/);
    assert.match(svg,unit==='c'?/8\.0°/:/46\.4°/);
    assert.match(svg,/id="umbrella-mask"[^>]*><image width="12" height="12" href="data:image\/png;base64,/);
    assert.match(svg,/href="#asset-umbrella"/);
    assert.match(svg,/>40%<\/text>/);
    assert.equal((svg.match(/href="#asset-umbrella"/g)??[]).length,(svg.match(/data-forecast-time=/g)??[]).length);
  }
  assert.doesNotMatch(render('style=classic&sections=hourly'),/id="asset-umbrella"/);
});

test('advanced forecast choices preserve old defaults and display 5 local dates',()=>{
  const weather={...w,days:w.days.map(d=>({...d,am:{code:0,rain:0},pm:{code:61,rain:40}}))};
  for(const dailyStyle of ['cards','horizon','range','flow'])for(const dailyMode of ['daily','split','am','pm']){
    const o=options('style=classic&days=5&dailyStyle='+dailyStyle+'&dailyMode='+dailyMode+'&rainDisplay=always');
    assert.equal(o.days,5);const svg=renderWeather(o,weather);
    assert.match(svg,/data-section="daily-forecast"/);assert.doesNotMatch(svg,/data-section="tomorrow"/);assert.match(svg,/12\/5/);assert.match(svg,/data-weather-tooltip=/);
  }
  assert.equal(options('days=5').days,2);
});

test('advanced provider requests five dates and derives distinct AM and PM weather',async()=>{
 const dates=['2026-12-01','2026-12-02','2026-12-03','2026-12-04','2026-12-05'];
 const hours=dates.flatMap(date=>Array.from({length:24},(_,i)=>date+'T'+String(i).padStart(2,'0')+':00'));
 const weather=await getWeather(options('days=5&dailyStyle=cards&dailyMode=split'),async url=>{
   if(url.hostname.startsWith('air-quality'))return Response.json({current:{pm10:10}});
   assert.equal(url.searchParams.get('forecast_days'),'5');
   return Response.json({timezone:'Asia/Seoul',current:{time:dates[0]+'T15:00',temperature_2m:8,weather_code:0,is_day:1},daily:{time:dates,weather_code:dates.map(()=>61)},hourly:{time:hours,temperature_2m:hours.map(()=>8),weather_code:hours.map((_,i)=>i%24<12?0:61),precipitation_probability:hours.map((_,i)=>i%24<12?0:60)}});
 });
 assert.equal(weather.days.length,5);assert.deepEqual(weather.days[0].am,{code:0,rain:0});assert.deepEqual(weather.days[0].pm,{code:61,rain:60});assert.equal(weather.hours.length,24);
});

test('City banner placement and supplemental tiles are independently controlled',()=>{
  const groups=['name','weather','metrics'];
  for(let mask=0;mask<8;mask++){
    const outside=groups.filter((_,i)=>mask&(1<<i));
    const svg=render('style=city&bannerOutside='+(outside.join(',')||'none'));
    for(const group of groups){
      assert.equal((svg.match(new RegExp('data-banner-group="'+group+'"','g'))??[]).length,1);
      assert.ok(svg.includes('data-banner-group="'+group+'" data-placement="'+(outside.includes(group)?'outside':'inside')+'"'));
    }
    assert.equal((svg.match(/8\.0°/g)??[]).length,2);
  }
  for(const outside of ['none','metrics','name,weather,metrics']){
    const svg=render('style=city&sections=details,daily,hourly&bannerOutside='+outside);
    assert.match(svg,/data-banner-group="metrics"/);
    assert.doesNotMatch(svg,/data-metric=/);
    const noSummary=render('style=city&summary=false&bannerOutside='+outside);
    assert.doesNotMatch(noSummary,/data-banner-group="metrics"/);
    assert.match(noSummary,/data-metric=/);
    assert.match(svg,/data-banner-group="weather"/);
  }
  const hidden=render('style=city&showName=false&bannerOutside=name');
  assert.doesNotMatch(hidden,/data-banner-group="name"/);
  assert.throws(()=>options('bannerOutside=invalid'));
  assert.equal(widgetURL('https://example.workers.dev',{lat:0,lon:0,bannerOutside:'name,weather'}).searchParams.get('bannerOutside'),'name,weather');
});
