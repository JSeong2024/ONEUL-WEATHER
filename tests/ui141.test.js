import test from 'node:test';
import assert from 'node:assert/strict';
import {parseOptions} from '../src/options.js';
import {renderWeather,ui141Brand,ui141Marker} from '../src/render.js';
import {ui141Projection} from '../src/city.js';
import {ui141SolarEvents,hourlyForecast,dayForecast} from '../src/render-forecast.js';
import {widgetURL} from '../docs/location.js';
const opt=(q='')=>parseOptions(new URLSearchParams('lat=36.625&lon=127.461&lang=ko&eclipse=off&'+q));
const date='2026-12-02';
const days=[{date,sunrise:'07:25',sunset:'17:15',code:0,low:1,high:18,rain:21},{date:'2026-12-03',sunrise:'07:26',sunset:'17:15',code:61,low:10,high:15,rain:60},{date:'2026-12-04',code:1,low:2,high:13,rain:0}];
const hours=Array.from({length:24},(_,i)=>({time:date+'T'+String(i).padStart(2,'0')+':00',temperature:i,code:0,rain:0,day:true}));
const weather={temperature:9.6,apparent:6.8,humidity:40,day:true,code:0,time:date+'T06:00',timezone:'Asia/Seoul',utcOffsetSeconds:32400,days,hours,wind:2,direction:45,uv:1,air:{pm10:10,pm25:5},sunrise:'07:25',sunset:'17:15'};
const render=q=>renderWeather(opt(q),weather,new Date('2026-12-02T01:00:00Z'));
test('City summary defaults outside; metrics toggles only the lower tiles',()=>{
 const svg=render('style=city&sections=details,daily,hourly');
 assert.match(svg,/data-banner-group="metrics" data-placement="outside"/);
 assert.doesNotMatch(svg,/data-metric=|id="city-banner-shade"|id="city-reading-shade"/);
 assert.doesNotMatch(render('style=city&summary=false'),/data-banner-group="metrics"/);
 assert.match(render('style=city&summary=false'),/data-metric=/);
});
test('outside weather and summary use compact B layout with retained current icon',()=>{
 const svg=render('style=city&bannerOutside=weather,metrics');
 assert.match(svg,/data-banner-group="weather" data-placement="outside"><g data-weather-tooltip=/);
 assert.match(svg,/data-summary-layout="compact"/);
 assert.doesNotMatch(render('style=city&bannerOutside=metrics'),/data-banner-group="weather" data-placement="inside"><g data-weather-tooltip=/);
});
test('title presets, marker settings, option validation and URL roundtrip',()=>{
 for(const style of ['modern','outline','solid','aurora','auroraBadge','rgb','signature','watercolor'])assert.match(render('titleStyle='+style),new RegExp('data-title-style="'+style+'"'));
 assert.doesNotMatch(render('showTitle=false&markerStyle=none'),/data-title-style=|data-location-marker=/);
 assert.throws(()=>opt('titleColor=bad'));assert.throws(()=>opt('markerSize=99'));assert.throws(()=>opt('titleAlign=bad'));
 const u=widgetURL('https://example.workers.dev',{lat:1,lon:2,titleStyle:'signature',summary:false,markerSize:20,solarEvents:false});
 const parsed=parseOptions(u.searchParams);assert.equal(parsed.titleStyle,'signature');assert.equal(parsed.summary,false);assert.equal(parsed.markerSize,20);assert.equal(parsed.solarEvents,false);
});
test('hourly event badges preserve sample counts and respect explicit disable',()=>{
 const labels={hourly:'시간별 예보',sunrise:'일출',sunset:'일몰'};
 for(const hourStyle of ['default','cards','flow']){
 const a=hourlyForecast({...opt(),hours:24,hourStyle},hours,()=>'',()=>'',String,140,date,days[1],{tomorrow:'내일'},labels,days);
 const b=hourlyForecast({...opt(),hours:24,hourStyle,solarEvents:false},hours,()=>'',()=>'',String,140,date,days[1],{tomorrow:'내일'},labels,days);
 assert.equal((a.body.match(/data-forecast-time=/g)||[]).length,24);assert.match(a.body,/data-solar-event="sunrise"/);assert.match(a.body,/data-solar-event="sunset"/);assert.doesNotMatch(b.body,/data-solar-event=/);assert.ok(a.height>b.height);
 }
});
test('daily backgrounds are uniform in all three card styles',()=>{
 for(const dailyStyle of ['cards','range','flow']){
 const a=dayForecast({...opt(),days:3,dailyStyle},days,()=>'',()=>'',String,140);
 assert.equal((a.body.match(/class="forecast-card"/g)||[]).length,3);assert.doesNotMatch(a.body,/class="forecast-(today|tomorrow)"/);assert.match(a.body,/class="hour-next">내일/);
 }
});
test('shared celestial projection preserves seam and horizon; no warp with all readings outside',()=>{
 for(const alt of [-5,0,10,30,60,90]){const a=ui141Projection(10,alt),b=ui141Projection(414,alt);assert.ok(Math.abs(b[0]-a[0]-404)<1e-8);assert.ok(Math.abs(b[1]-a[1])<1e-8);}
 assert.deepEqual(ui141Projection(150,0),[150,108]);assert.deepEqual(ui141Projection(150,30,{bannerOutside:['name','weather']}),[150,108-92*30/90]);
});

test('Worker and generated browser bundle produce identical City UI for shared input',async()=>{
 const {createPreviewEngine}=await import('../docs/preview-engine.js');
 const {cityAssets}=await import('../src/pixel-assets.generated.js');
 const {getAstronomy}=await import('../src/astronomy.js');
 const {cityLayerRequest}=await import('../src/render.js');
 const {createCityLayerLoader,loadCityLayerPair}=await import('../src/city-layer-loader.js');
 const {readFile}=await import('node:fs/promises');
 const engine=createPreviewEngine({},cityAssets);
 const date=new Date('2026-12-02T01:00:00Z');
 const load=createCityLayerLoader(path=>readFile(path));
 for(const titleStyle of ['modern','outline','solid','aurora','auroraBadge','rgb','signature','watercolor']){
  const query='lat=36.625&lon=127.461&style=city&lang=ko&eclipse=off&bannerOutside=name,weather,metrics&sections=details,daily,hourly&titleStyle='+titleStyle+'&markerStyle=aurora&hours=12';
  const a=parseOptions(new URLSearchParams(query)),b=engine.parseOptions(new URLSearchParams(query));
  assert.deepEqual(b,a);
  const astro=getAstronomy(a,date,true);
  const layers=await loadCityLayerPair(cityLayerRequest(a,weather,date,astro),load);
  const worker=renderWeather(a,weather,date,astro,null,layers),browser=engine.renderWeather(b,weather,date,astro,null,layers);
  assert.equal(browser,worker,titleStyle);
  assert.match(worker,/data-city-renderer="layered"/);
  assert.match(worker,/data-summary-layout="compact"/);
  assert.doesNotMatch(worker,/data-metric=/);
 }
});


test('City header spacing follows title and location visibility',()=>{
 const cases=[
  ['titleStyle=modern',36],
  ['titleStyle=outline',42],
  ['titleStyle=solid',42],
  ['titleStyle=aurora',36],
  ['titleStyle=auroraBadge',42],
  ['titleStyle=rgb',36],
  ['titleStyle=signature',42],
  ['titleStyle=watercolor',42],
  ['titleStyle=modern&bannerOutside=name,metrics',60],
  ['titleStyle=signature&bannerOutside=name,metrics',68],
  ['showTitle=false&bannerOutside=name,metrics',34],
  ['showTitle=false&bannerOutside=metrics',10],
  ['showTitle=false&showName=false&bannerOutside=name,metrics',10]
 ];

 for(const [query,y] of cases){
  const svg=render('style=city&'+query);
  assert.match(svg,new RegExp('data-city-banner-y="'+y+'"'));
  assert.ok(svg.includes('transform="translate(0 '+(y-60)+')"'));
 }

 const normal=render('style=city&titleStyle=modern');
 const hidden=render('style=city&showTitle=false');
 const height=svg=>Number(svg.match(/^<svg[^>]* height="([0-9]+)"/)[1]);

 assert.equal(height(normal)-height(hidden),26);
 assert.doesNotMatch(hidden,/data-title-style=/);
 assert.doesNotMatch(render('style=classic'),/data-city-banner-y=/);
});
