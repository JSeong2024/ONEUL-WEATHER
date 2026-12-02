import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {renderWeather,cityLayerRequest} from '../src/render.js';
import {createPreviewEngine} from '../docs/preview-engine.js';
import {createCityLayerLoader,loadCityLayerPair} from '../src/city-layer-loader.js';
import {parseOptions} from '../src/options.js';
import {getAstronomy} from '../src/astronomy.js';
import {cityAssets} from '../src/pixel-assets.generated.js';
import {handle} from '../src/index.js';
const date=new Date('2026-12-02T03:00:00Z');
const o=parseOptions(new URLSearchParams('lat=37.506&lon=127.006&style=city&lang=ko&eclipse=off'));
const days=['2026-12-02','2026-12-03'].map(date=>({date,code:0,high:8,low:-2,rain:0,sunrise:'07:30',sunset:'17:15'}));
const weather={time:'2026-12-02T12:00',timezone:'Asia/Seoul',utcOffsetSeconds:32400,currentEpoch:date.getTime()/1000,day:true,temperature:5,apparent:3,humidity:50,wind:2,direction:90,uv:2,air:{pm10:15,pm25:7},days,hours:[],forecastHours:[],sunrise:'07:30',sunset:'17:15'};
const astro=getAstronomy(o,date,true);
for(const [code,count] of [[0,0],[1,2],[2,4],[3,0],[61,0],[73,0],[45,0]]){
 const w={...weather,code};
 const layers=await loadCityLayerPair(cityLayerRequest(o,w,date,astro),createCityLayerLoader(path=>readFile(path)));
 const svg=renderWeather(o,w,date,astro,null,layers);
 const browser=createPreviewEngine({},cityAssets).renderWeather(o,w,date,astro,null,layers);
 const markers=s=>[...s.matchAll(/data-city-layer="([^"]+)"|data-city-cloud="([^"]+)"/g)].map(m=>m[1]??m[2]);
 assert.deepEqual(markers(svg),markers(browser),'browser/worker parity '+code);
 assert.equal((svg.match(/data-city-cloud=/g)??[]).length,count,'cloud count '+code);
 if(code===45){assert.match(svg,/data-city-renderer="legacy"/);assert.equal(Object.keys(layers).length,0);}
 else {assert.match(svg,/data-city-renderer="layered"/);assert.equal(Object.keys(layers).length,2);assert.ok(svg.indexOf('data-city-layer="sky"')<svg.indexOf('data-city-layer="landscape"'));}
 console.log('PASS City renderer parity: WMO',code);
}
const health=await (await handle(new Request('https://example.test/health'),null,{cache:null,assetBinding:{}})).json();
assert.equal(health.version,'1.4.1');assert.equal(health.cityLayerStaticAssets,true);
console.log('PASS release health and layer binding marker');
