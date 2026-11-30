import test from 'node:test';
import assert from 'node:assert/strict';
import {getWeather,civilStamp,weatherEpoch,futureHour,sameForecastDay} from '../src/weather.js';
import {localWeatherTime,cityBackgrounds} from '../src/city.js';
import {renderWeather} from '../src/render.js';
import {parseOptions} from '../src/options.js';
import {getSkyTrack} from '../src/astronomy.js';
import {enrichKma} from '../src/kma.js';
import {createPreviewEngine} from '../docs/preview-engine.js';
const sec=s=>Date.parse(s)/1000;
const fixture=(zone,offset,current,days,hours,sunrise=[],sunset=[])=>({timezone:zone,utc_offset_seconds:offset,current:{time:sec(current),temperature_2m:10,is_day:0,weather_code:0},daily:{time:days.map(sec),sunrise,sunset},hourly:{time:hours.map(sec),temperature_2m:hours.map(()=>9),is_day:hours.map(()=>0),weather_code:hours.map(()=>0)}});
const get=async data=>getWeather({lat:0,lon:0,days:2},async url=>{
 assert.equal(url.searchParams.get('timeformat'),'unixtime');
 return Response.json(url.hostname.startsWith('air-quality')?{timezone:data.timezone,utc_offset_seconds:data.utc_offset_seconds,current:{time:data.current.time,pm10:12,pm2_5:-1}}:data);
});
test('DST autumn repeated hour stays in UTC order through normalization and rendering',async()=>{
 const data=fixture('America/New_York',-14400,'2026-11-01T05:30Z',['2026-11-01T04:00Z','2026-11-02T04:00Z'],['2026-11-01T05:00Z','2026-11-01T06:00Z','2026-11-01T07:00Z']);
 const w=await get(data);assert.equal(w.time,'2026-11-01T01:30');
 assert.deepEqual(w.hours.map(h=>h.time),['2026-11-01T01:00','2026-11-01T02:00']);
 assert.equal(weatherEpoch(w),Date.parse('2026-11-01T05:30Z'));
 assert.ok(futureHour(w.hours[0],w));assert.equal(w.days[1].date,'2026-11-02');
 const svg=renderWeather(parseOptions(new URLSearchParams('lat=40.7&lon=-74&style=classic')),w);
 assert.match(svg,/data-forecast-time="2026-11-01T01:00"/);
 assert.match(svg,/06:00 UTC/);assert.equal(w.air.pm25,null);
 const engine=createPreviewEngine();
 const p=await engine.getWeather({lat:0,lon:0},async u=>Response.json(data));
 assert.deepEqual(p.hours,w.hours);
});
test('DST spring skips nonexistent civil hour; fractional offsets and date line stay correct',async()=>{
 const w=await get(fixture('America/New_York',-18000,'2026-03-08T05:30Z',['2026-03-08T05:00Z','2026-03-09T05:00Z'],['2026-03-08T06:00Z','2026-03-08T07:00Z','2026-03-08T08:00Z']));
 assert.deepEqual(w.hours.map(h=>h.time.slice(11)),['01:00','03:00','04:00']);
 const t=sec('2026-12-01T18:30Z');
 for(const [zone,expected] of [['Asia/Kathmandu','2026-12-02T00:15:00'],['Asia/Kolkata','2026-12-02T00:00:00'],['Pacific/Chatham','2026-12-02T08:15:00'],['Pacific/Kiritimati','2026-12-02T08:30:00'],['America/St_Johns','2026-12-01T15:00:00']])assert.equal(civilStamp(t,zone),expected,zone);
 assert.equal(civilStamp(t,'bad-zone',20700),'2026-12-02T00:15:00');
 assert.equal(localWeatherTime({timezone:'Asia/Kathmandu'},new Date(t*1000)).toISOString(),'2026-12-02T00:15:00.000Z');
});
test('polar missing solar events stay unavailable; south and north solstice tracks differ',async()=>{
 const d=fixture('Europe/Oslo',3600,'2026-12-21T12:00Z',['2026-12-20T23:00Z','2026-12-21T23:00Z'],[],[null,0],[null,0]);
 const w=await get(d);assert.equal(w.sunrise,'—');assert.equal(w.sunset,'—');
 const midnight=sec('2026-12-20T23:00Z');
 const polar=await get({...d,daily:{...d.daily,sunrise:[midnight,0],sunset:[midnight,0]}});
 assert.equal(polar.sunrise,'—');assert.equal(polar.sunset,'—');
 assert.deepEqual(cityBackgrounds(w,0,'auto',new Date('2026-12-21T12:00Z')),['clear-night']);
 const date=new Date('2026-12-21T12:00Z');
 const north=getSkyTrack({lat:78.22,lon:15.65},date),south=getSkyTrack({lat:-77.85,lon:166.67},date);
 assert.ok(north.samples.every(s=>s.sunVisibility===0));assert.ok(south.samples.every(s=>s.sunVisibility>0));
 const engine=createPreviewEngine({}, {'clear-night':'data:image/webp;base64,YQ=='});
 const svg=engine.renderWeather(engine.parseOptions(new URLSearchParams('lat=-33.9&lon=151.2&style=city')),w,date,{phase:.5,event:null});
 assert.doesNotMatch(svg,/data-city-polaris/);
});
test('forecast cache calendar boundary is based on location not server time',async()=>{
 const w=await get(fixture('Asia/Kathmandu',20700,'2026-12-01T18:00Z',['2026-11-30T18:15Z','2026-12-01T18:15Z'],[]));
 assert.ok(sameForecastDay(w,Date.parse('2026-12-01T18:14Z')));
 assert.equal(sameForecastDay(w,Date.parse('2026-12-01T18:15Z')),false);
});
test('KMA does not run for overseas or zero-coordinate placeholders even with a grid',async()=>{
 const w={timezone:'Asia/Tokyo',time:'2026-12-01T12:00'};
 const opts={lat:35.69,lon:139.69,kmaGrid:{nx:60,ny:127}};
 const never=()=>assert.fail('unexpected KMA request');
 assert.equal(await enrichKma(opts,w,{serviceKey:'key',fetcher:never}),w);
 assert.equal(await enrichKma({...opts,lat:0,lon:0},{...w,timezone:'Asia/Seoul'},{serviceKey:'key',fetcher:never}).then(x=>x.time),w.time);
});

import {handle} from '../src/index.js';
test('normalized cache distinguishes configured KMA and Open-Meteo-only data',async()=>{
 const data=fixture('Asia/Seoul',32400,'2026-12-01T03:00Z',['2026-11-30T15:00Z','2026-12-01T15:00Z'],[]);
 // Legacy ISO records also exercise the cache independent of the CI clock.
 data.current.time='2026-12-01T12:00';data.daily.time=['2026-12-01','2026-12-02'];
 const keys=new Map();let requests=0;
 const cache={match:async k=>keys.get(k.url)?.clone(),put:async(k,v)=>{keys.set(k.url,v.clone());}};
 const fetcher=async url=>{requests++;return Response.json(url.hostname.startsWith('air-quality')?{current:{pm10:1}}:data);};
 const req=new Request('https://example.test/weather.json?lat=0&lon=0');
 const ctx={waitUntil:()=>{}};
 assert.equal((await handle(req,ctx,{fetcher,cache})).status,200);
 assert.equal((await handle(req,ctx,{fetcher,cache,kmaServiceKey:'secret'})).status,200);
 assert.equal(requests,4);
 assert.ok([...keys.keys()].some(k=>k.includes('kma=0'))&&[...keys.keys()].some(k=>k.includes('kma=1')));
 assert.ok([...keys.keys()].every(k=>!k.includes('secret')));
 assert.equal((await handle(req,ctx,{fetcher,cache,kmaServiceKey:'secret'})).status,200);assert.equal(requests,4);
});
