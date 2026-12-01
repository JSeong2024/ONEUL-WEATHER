import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {selectCityLayers,cityLayerFiles} from '../src/city-layers.js';
import {resolveCityScene,composeLayeredCity} from '../src/city-layer-renderer.js';
import {validCityLayerBytes,createCityLayerLoader,loadCityLayerPair,bindingLayerReader} from '../src/city-layer-loader.js';
import {previewLayerAssets} from '../docs/city-preview-layers.js';
const civilDate=new Date('2026-12-15T12:00:00Z');
const kindFor=code=>code===0?0:code===3?2:1;
for(const lat of [37,-37,0,89,-89])for(const [code,count,condition] of [[0,0,'clear'],[1,2,'partly-cloudy'],[2,4,'mostly-cloudy'],[3,0,'overcast']])for(const day of [true,false])test(`actual WMO ${code} latitude ${lat} day ${day}`,()=>{
 const args={weather:{code,day},kind:kindFor(code),latitude:lat,localDate:civilDate};const r=selectCityLayers(args);
 assert.equal(r.condition,condition);assert.equal(r.cloudCount,count);assert.equal(r.mode,'layered');
 assert.equal(selectCityLayers({...args,available:()=>false}).cloudCount,count);
 assert.equal(selectCityLayers({...args,event:{visible:true}}).cloudCount,0);
});
const reader=path=>readFile(new URL('../'+path,import.meta.url));
const base='https://example.test/assets/';
const engine={validCityLayerBytes,createCityLayerLoader,loadCityLayerPair,cityLayerRequest:(o,w,d,a)=>({weather:w,kind:kindFor(w.code),scene:o.scene,latitude:o.lat,localDate:d,event:a.event})};
for(const code of [0,1,2,3])test(`Worker, browser and filesystem parity WMO ${code}`,async()=>{
 const w={code,day:true},o={lat:37,style:'city',images:true,scene:'auto',animated:true},a={};const args=engine.cityLayerRequest(o,w,civilDate,a);
 const fetcher=async req=>new Response(await reader(new URL(typeof req==='string'?req:req.url??String(req)).pathname.slice(1)),{headers:{'content-type':'image/webp'}});
 const [node,browser,worker]=await Promise.all([loadCityLayerPair(args,createCityLayerLoader(reader)),previewLayerAssets(engine,o,w,civilDate,a,fetcher,base),loadCityLayerPair(args,createCityLayerLoader(bindingLayerReader({fetch:fetcher},'https://example.test')))]);
 assert.deepEqual(worker,node);assert.deepEqual(browser,node);
 const assets={...node};for(const k of ['soft','wispy'])assets[`cloud-${k}-day`]=node[Object.keys(node)[0]];
 const selection=resolveCityScene(w,args.kind,'auto',assets,o,civilDate);
 const svg=composeLayeredCity({selection,assets,weather:w,options:o,date:civilDate});
 assert.equal((svg.match(/data-city-cloud=/g)||[]).length,[0,2,4,0][code]);
});

test('all 48 actual layers pass container/dimension/alpha validation',async()=>{for(const [key,path] of Object.entries(cityLayerFiles))assert.ok(validCityLayerBytes(await reader(path),key),key)});
test('valid but wrong-size WebP rejected',()=>{const small=Buffer.from('UklGRh4AAABXRUJQVlA4TBEAAAAvAAAAAAfQ//73v/+BiOh/AAA=','base64');assert.equal(validCityLayerBytes(small,'clear_night_sky'),false)});
test('missing cloud artwork still produces four fallback cloud shapes',async()=>{const w={day:true,code:2},o={lat:37,animated:true},args={weather:w,kind:1,latitude:o.lat,localDate:civilDate};const assets=await loadCityLayerPair(args,createCityLayerLoader(reader));const selection=resolveCityScene(w,1,'auto',assets,o,civilDate);const svg=composeLayeredCity({selection,assets,weather:w,options:o,date:civilDate});assert.equal((svg.match(/data-city-cloud=/g)||[]).length,4);assert.equal((svg.match(/<path transform="scale/g)||[]).length,4)});
