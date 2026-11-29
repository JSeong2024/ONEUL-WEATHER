import test from 'node:test';
import assert from 'node:assert/strict';
import {modelEpoch,snapshotWeather,updateMetadata,retrieveWeather} from '../scripts/refresh-core.js';
import {parseOptions} from '../src/options.js';
import {renderWeather} from '../src/render.js';
const point={lat:36.625,lon:127.461};
const w={time:'2026-11-29T07:15',utcOffsetSeconds:32400,timezone:'Asia/Seoul',temperature:-2.5,day:false,code:0,days:[{date:'2026-11-29'},{date:'2026-11-30'},{date:'2026-12-01'}],hours:[]};
const now=()=>new Date('2026-11-29T01:10:00Z'),sleep=async()=>{};
test('freshness compares local model time with UTC generation time',()=>{
  assert.equal(modelEpoch(w),Date.parse('2026-11-28T22:15:00Z'));
  assert.deepEqual(updateMetadata(w,now()),{generatedAt:'2026-11-29 10:10',stale:true,fallback:false,ageMinutes:175});
  assert.equal(updateMetadata(w,new Date('2026-11-28T22:59:00Z')).stale,false);
  assert.equal(updateMetadata(w,new Date('2026-11-28T23:00:00Z')).stale,true);
  assert.equal(modelEpoch({...w,utcOffsetSeconds:null}),null);
});
test('snapshot must match location and contain valid weather',()=>{
 const snapshot={version:1,...point,weather:w};
 assert.equal(snapshotWeather(snapshot,point),w);
 assert.equal(snapshotWeather(snapshot,{...point,lat:0}),null);
 assert.equal(snapshotWeather({...snapshot,weather:{}},point),null);
});
test('transient failure retries at most twice, then falls back',async()=>{
 const delays=[];let calls=0;
 const result=await retrieveWeather(async()=>{calls++;throw Error('network');},w,{now,sleep:async ms=>delays.push(ms)});
 assert.equal(result.fallback,true);assert.equal(result.weather,w);assert.equal(calls,3);assert.deepEqual(delays,[2000,5000]);
});
test('successful retry replaces saved data and refuses regressed model time',async()=>{
 let calls=0;const newer={...w,time:'2026-11-29T10:00'};
 const result=await retrieveWeather(async()=>{if(++calls===1)throw Error('network');return newer;},w,{now,sleep});
 assert.equal(result.weather,newer);assert.equal(result.fallback,false);assert.equal(calls,2);
 const older=await retrieveWeather(async()=>w,newer,{now,sleep});
 assert.equal(older.weather,newer);assert.equal(older.fallback,true);
});
test('429 is not retried and no snapshot means failure',async()=>{
 let calls=0;const load=async()=>{calls++;throw Object.assign(Error('limit'),{status:429});};
 const r=await retrieveWeather(load,w,{now,sleep});
 assert.equal(calls,1);assert.equal(r.fallback,true);
 await assert.rejects(retrieveWeather(load,null,{now,sleep}),/limit/);
});
test('stale but valid data is flagged after bounded retries',async()=>{
 let calls=0;const result=await retrieveWeather(async()=>{calls++;return w;},null,{now,sleep});
 assert.equal(calls,3);assert.equal(result.fallback,false);assert.equal(updateMetadata(result.weather,now()).stale,true);
});
test('scheduled widget shows both timestamps and a visible fallback warning',()=>{
 const o=parseOptions(new URLSearchParams('lat=36.625&lon=127.461&lang=ko&style=classic&layout=compact'));
 const svg=renderWeather(o,w,now(),null,updateMetadata(w,now(),true));
 assert.match(svg,/2026-11-29 07:15/);assert.match(svg,/이미지 생성 시각: 2026-11-29 10:10/);
 assert.match(svg,/이전 기상 데이터/);assert.match(svg,/height="220"/);
 const normal=renderWeather(o,w,now());assert.doesNotMatch(normal,/이미지 생성 시각|이전 기상 데이터/);
});
