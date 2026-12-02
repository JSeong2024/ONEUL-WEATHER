import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {selectCityLayers,cityLayerFiles} from '../src/city-layers.js';
import {validCityLayerBytes,createCityLayerLoader,loadCityLayerPair} from '../src/city-layer-loader.js';
import {previewLayerAssets} from '../docs/city-preview-layers.js';
const times=[['dawn','05:45',false,'partly-cloudy_dawn_sky'],['day','12:00',true,'winter_partly-cloudy_day_sky'],['dusk','18:15',false,'partly-cloudy_dusk_sky'],['night','23:00',false,'winter_partly-cloudy_night_sky']];
const reader=path=>readFile(new URL('../'+path,import.meta.url));
for(const [time,clock,day,sky] of times)test('winter partly cloudy uses dedicated '+time+' landscape in both hemispheres',async()=>{
 const key=`winter_partly-cloudy_${time}_landscape`;
 const weather={code:1,day,sunrise:'06:00',sunset:'18:00'};
 for(const [latitude,stamp] of [[37,'2026-12-15'],[-37,'2026-07-15']]){
  const localDate=new Date(`${stamp}T${clock}:00Z`),args={weather,kind:1,scene:'auto',latitude,localDate};
  const selected=selectCityLayers(args);
  assert.equal(selected.season,'winter');assert.equal(selected.time,time);assert.equal(selected.condition,'partly-cloudy');assert.equal(selected.mode,'layered');assert.equal(selected.landscape,key);assert.equal(selected.sky,sky);assert.equal(selected.cloudCount,2);
  assert.ok(validCityLayerBytes(await reader(cityLayerFiles[key]),key));
  const reads=[];const loaded=await loadCityLayerPair(args,createCityLayerLoader(p=>{reads.push(p);return reader(p)}));
  assert.deepEqual(Object.keys(loaded),[sky,key]);assert.equal(reads.length,2);
  const engine={validCityLayerBytes,createCityLayerLoader,loadCityLayerPair,cityLayerRequest:()=>args};
  const browser=await previewLayerAssets(engine,{lat:latitude,style:'city'},weather,localDate,{},async url=>new Response(await reader(new URL(url).pathname.slice(1)),{headers:{'content-type':'image/webp'}}),'https://example.test/assets/');
  assert.deepEqual(browser,loaded);
  const fallback=selectCityLayers({...args,available:k=>k!==key});assert.equal(fallback.mode,'layered');assert.notEqual(fallback.landscape,key);
  const mostly=selectCityLayers({...args,weather:{...weather,code:2}});assert.equal(mostly.condition,'mostly-cloudy');assert.equal(mostly.cloudCount,4);assert.notEqual(mostly.landscape,key);
 }
});
