import test from 'node:test';
import assert from 'node:assert/strict';
import {getAstronomy,getSkyTrack,skyStepMs,eclipseModes,eclipseSprite,previewEclipse} from '../src/astronomy.js';
import {parseOptions} from '../src/options.js';
import {renderWeather} from '../src/render.js';

test('actual solar eclipse at Dallas on 2024-04-08',()=>{
  const o={lat:32.777,lon:-96.797,eclipse:'auto'};
  const result=getAstronomy(o,new Date('2024-04-08T18:42:30Z'));
  assert.ok(Number.isFinite(result.phase));
  assert.equal(result.event?.kind,'solar-total');
  assert.equal(result.event?.preview,false);
  assert.equal(getAstronomy({...o,lat:-33.869,lon:151.209},new Date('2024-04-08T18:42:30Z')).event,null);
});
test('actual annular eclipse at Albuquerque on 2023-10-14',()=>{
  const r=getAstronomy({lat:35.084,lon:-106.65},new Date('2023-10-14T16:36:00Z'));
  assert.equal(r.event?.kind,'solar-annular');
});
test('actual total lunar eclipse and local horizon check',()=>{
  const date=new Date('2025-09-07T18:11:00Z');
  assert.equal(getAstronomy({lat:37.566,lon:126.978},date).event?.kind,'lunar-total');
  assert.equal(getAstronomy({lat:40.713,lon:-74.006},date).event,null);
});
test('normal date and disabled detection',()=>{
  assert.equal(getAstronomy({lat:36.625,lon:127.461},new Date('2026-11-29T00:00:00Z')).event,null);
  assert.equal(getAstronomy({lat:32.777,lon:-96.797,eclipse:'off'},new Date('2024-04-08T18:42:30Z')).event,null);
});
test('preview modes have safe sprite mappings and explicit preview flag',()=>{
  for(const mode of eclipseModes.slice(2)){
    const event=previewEclipse(mode);
    assert.equal(event.preview,true);assert.equal(event.kind,mode);
    assert.ok(eclipseSprite(event));
  }
  assert.throws(()=>parseOptions(new URLSearchParams('lat=0&lon=0&eclipse=unknown')));
  assert.equal(previewEclipse('auto'),null);
});
test('preview is labeled, retains current weather and changes only the scene',()=>{
  const o=parseOptions(new URLSearchParams('lat=36.625&lon=127.461&lang=ko&style=pixel&eclipse=lunar-total&animated=false'));
  const w={time:'2026-11-29T01:00',utcOffsetSeconds:32400,temperature:8,apparent:6,humidity:45,day:true,code:61,timezone:'Asia/Seoul',days:[{date:'2026-11-29',high:12,low:1,code:61,rain:70}]};
  const s=renderWeather(o,w,new Date('2026-11-29T00:00:00Z'));
  assert.match(s,/개기월식 · 미리보기/);
  assert.match(s,/8\.0°C/);assert.match(s,/비/);
  assert.match(s,/data-background="clear-night"/);
  assert.match(s,/data-city-celestial="eclipse"/);
  assert.doesNotMatch(s,/@keyframes/);
  assert.doesNotMatch(renderWeather({...o,style:'classic'},w),/개기월식/);
});

test('20-minute sky grid is location-specific and includes precise rise/set events',()=>{
 const o={lat:37.566,lon:126.978,eclipse:'off'},date=new Date('2026-12-01T00:07:00Z');
 const track=getSkyTrack(o,date);
 assert.ok(track);assert.equal(track.stepMinutes,20);assert.equal(skyStepMs,1200000);
 assert.equal(track.samples[0].t,date.getTime());
 assert.ok(track.samples.slice(1).every(s=>s.t%skyStepMs===0||track.events.some(e=>e.t===s.t)));
 assert.ok(track.samples.every(s=>[s.sun.alt,s.sun.az,s.moon.alt,s.moon.az,s.illumination,s.tilt].every(Number.isFinite)));
 const other=getSkyTrack({...o,lat:-33.869,lon:151.209},date);
 assert.notEqual(track.samples[0].sun.alt,other.samples[0].sun.alt);
 const winter=getSkyTrack(o,new Date('2026-06-21T00:07:00Z'));
 assert.notEqual(track.samples[0].sun.alt,winter.samples[0].sun.alt);
 const sunrise=getSkyTrack(o,new Date('2026-12-01T20:00:00Z'));
 assert.ok(sunrise.events.some(e=>e.body==='sun'&&e.direction===1));
 for(const event of sunrise.events)assert.equal(sunrise.samples.find(s=>s.t===event.t)?.[event.body+'Visibility'],0);
 assert.ok(getSkyTrack({lat:89,lon:0},date));
});
test('tracked renderer animates independent bodies, continuous lunar mask and twilight opacity',()=>{
 const o=parseOptions(new URLSearchParams('lat=37.566&lon=126.978&lang=ko&style=city&eclipse=off'));
 const date=new Date('2026-12-01T00:07:00Z');
 const w={time:'2026-12-01T09:07',timezone:'Asia/Seoul',day:true,temperature:8,code:0,days:[],hours:[]};
 const astro=getAstronomy(o,date,true);
 assert.ok(astro.track);
 const s=renderWeather(o,w,date,astro);
 assert.match(s,/data-city-sky-track="20"/);
 assert.match(s,/id="city-track-sun"/);assert.match(s,/id="city-track-moon"/);
 assert.match(s,/data-moon-tilt=/);assert.match(s,/id="city-track-moon-lit"/);
 assert.match(s,/<animate attributeName="d"/);assert.match(s,/<animateTransform attributeName="transform" type="rotate"/);
 assert.doesNotMatch(renderWeather({...o,animated:false},w,date,astro),/<animate(?:Transform)?\b/);
});
