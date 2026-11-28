import test from 'node:test';
import assert from 'node:assert/strict';
import {getAstronomy,eclipseModes,eclipseSprite,previewEclipse} from '../src/astronomy.js';
import {parseOptions} from '../src/options.js';
import {renderWeather} from '../src/render.js';
import {hasEclipseSprites} from '../src/sprites.js';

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
  assert.match(s,/data-background="clear_night"/);
  if(hasEclipseSprites)assert.match(s,/data-sprite="lunar_eclipse_total:1"/);
  assert.doesNotMatch(s,/@keyframes/);
  assert.doesNotMatch(renderWeather({...o,style:'classic'},w),/개기월식/);
});
