import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import pkg from '../package.json' with {type:'json'};
import {serviceVersion} from '../docs/service.js';
import {handle} from '../src/index.js';
import {smokeWorker} from '../scripts/smoke-worker.mjs';
test('release version agrees across package, page and health endpoint',async()=>{
 const html=await readFile(new URL('../docs/index.html',import.meta.url),'utf8');
 assert.equal(serviceVersion,pkg.version);
 assert.ok(html.includes('<span class="version">v'+pkg.version+'</span>'));
 const r=await handle(new Request('https://example.test/health'),null,{cache:null});
 const data=await r.json();
 assert.equal(data.version,pkg.version);
 for(const flag of ['weatherJSON','advancedForecast','bannerPlacement','weatherTimeEpoch','uiCustomization'])assert.equal(data[flag],true);
});
test('deployment smoke checks reject outdated versions and stale weather',async()=>{
 const dates=Array.from({length:5},(_,i)=>'2026-12-0'+(i+1));
 const fixture={timezone:'Asia/Seoul',utc_offset_seconds:32400,current:{time:Date.parse(dates[0]+'T12:00+09:00')/1000,temperature_2m:8,is_day:1,weather_code:0},daily:{time:dates.map(date=>Date.parse(date+'T00:00+09:00')/1000),weather_code:[0,1,2,3,0],temperature_2m_max:[10,11,12,13,14],temperature_2m_min:[0,1,2,3,4]}};
 const fetcher=async u=>Response.json(u.hostname.startsWith('air-quality')?{current:{pm10:10}}:fixture);
 const transport=async u=>handle(new Request(u),null,{cache:null,fetcher});
 const result=await smokeWorker('https://example.test',{fetcher:transport});
 assert.equal(result.version,pkg.version);assert.equal(result.forecastDays,5);
 await assert.rejects(smokeWorker('https://example.test',{fetcher:async()=>Response.json({version:'1.1.0'})}),/version/);
 await assert.rejects(smokeWorker('https://example.test',{fetcher:async u=>{
   const response=await transport(u);
   if(u.pathname==='/weather.json'){const data=await response.json();return Response.json({...data,stale:true});}
   return response;
 }}),/stale/);
});

import {buildPreview} from '../scripts/build-preview.js';
test('browser bundle generation is independent of checkout line endings',async()=>{
 const files=['astronomy','options','weather','sprites','pixel','city-layers-manifest.generated','city-layers','city-layer-renderer','city-layer-loader','city','render-format','render-forecast','render'];
 const sources=Object.fromEntries(await Promise.all(files.map(async name=>[name,await readFile(new URL('../src/'+name+'.js',import.meta.url),'utf8')])));
 const windows=Object.fromEntries(Object.entries(sources).map(([name,source])=>[name,source.replace(/\r?\n/g,'\r\n')]));
 assert.equal(buildPreview(windows),buildPreview(sources));
 const tracked=await readFile(new URL('../docs/preview-engine.js',import.meta.url),'utf8');
 assert.equal(buildPreview(sources),tracked.replace(/\r\n/g,'\n'));
});
