import test from 'node:test';
import assert from 'node:assert/strict';
import {handle} from '../src/index.js';
import {getWeather} from '../src/weather.js';
import {endpointOrigin,embedCode,checkService,publicEndpoint,supportsForecastLayout,serviceVersion} from '../docs/service.js';
const request=(query='lat=0&lon=0',headers={})=>new Request('https://example.test/weather.svg?'+query,{headers});
const fixture={timezone:'UTC',utc_offset_seconds:0,current:{time:'2026-11-29T01:00',temperature_2m:8,weather_code:0,is_day:1},daily:{time:['2026-11-29','2026-11-30','2026-12-01'],weather_code:[0,0,0]}};
const fetcher=async url=>Response.json(url.hostname.startsWith('air-quality')?{current:{pm10:12,pm2_5:6}}:fixture);
const deny={limit:async()=>({success:false})};
test('client limit rejects before cache or provider work',async()=>{
  let key;
  const res=await handle(request(undefined,{'CF-Connecting-IP':'192.0.2.1'}),null,{limiter:{limit:async args=>{key=args.key;return {success:false};}},cache:{match:()=>assert.fail('cache called')},fetcher:()=>assert.fail('provider called')});
  assert.equal(key,'192.0.2.1');assert.equal(res.status,429);assert.equal(res.headers.get('retry-after'),'60');
});
test('upstream limit blocks misses but allows valid cached weather',async()=>{
  const missed=await handle(request(),null,{upstreamLimiter:deny,cache:null,fetcher:()=>assert.fail('provider called')});
  assert.equal(missed.status,429);
  const cached=await getWeather({lat:0,lon:0},fetcher);
  const hit=await handle(request(),null,{upstreamLimiter:deny,cache:{match:async()=>Response.json(cached)},fetcher:()=>assert.fail('provider called')});
  assert.equal(hit.status,200);
});
test('limiter failures do not bypass provider protection',async()=>{
  const broken={limit:async()=>{throw Error('unavailable');}};
  for(const config of [{limiter:broken},{upstreamLimiter:broken}]){
    const response=await handle(request(),null,{...config,cache:null,fetcher:()=>assert.fail('provider called')});
    assert.equal(response.status,503);
  }
});
test('health is a liveness endpoint with cross-origin access',async()=>{
  const r=await handle(new Request('https://example.test/health'),null,{limiter:deny,cache:null});
  assert.equal(r.status,200);assert.equal(r.headers.get('access-control-allow-origin'),'*');
  assert.equal((await r.clone().json()).cityLayout,true);
  assert.deepEqual(await checkService('https://example.test',async()=>r),{version:serviceVersion,rateLimit:true,metricsTiles:true});
  const tooLong=await handle(request('name='+'a'.repeat(2049)),null,{cache:null});
  assert.equal(tooLong.status,414);
});
test('public endpoint and embed helpers',async()=>{
  assert.equal(endpointOrigin(''),'');assert.doesNotThrow(()=>endpointOrigin(publicEndpoint));assert.equal(endpointOrigin('https://example.workers.dev/'),'https://example.workers.dev');
  for(const x of ['http://example.com','https://example.com/path','https://user:pass@example.com','https://example.com/?key=secret'])assert.throws(()=>endpointOrigin(x));
  assert.equal(embedCode('https://example.test/weather.svg?lat=0&lon=0'),'[![Weather](https://example.test/weather.svg?lat=0&lon=0)](https://github.com/JSeong2024/ONEUL-WEATHER)');
  assert.equal(embedCode('https://example.test/weather.svg?lat=0&lon=0','html'),[
    '<p align="center">',
    '  <a href="https://github.com/JSeong2024/ONEUL-WEATHER">',
    '    <img src="https://example.test/weather.svg?lat=0&amp;lon=0" alt="Weather" width="480">',
    '  </a>',
    '</p>'
  ].join('\n'));
  assert.deepEqual(await checkService('https://example.test',async url=>{assert.equal(url.pathname,'/health');return Response.json({status:'ok',version:'0.7.2',rateLimit:true});}),{version:'0.7.2',rateLimit:true});
  await assert.rejects(checkService('https://example.test',async()=>new Response('',{status:503})));
});

test('configurator uses the new forecast preview with compatible Workers',()=>{
  assert.equal(supportsForecastLayout('1.0.0'),false);
  assert.equal(supportsForecastLayout('1.1.0'),true);
  assert.equal(supportsForecastLayout('1.2.0'),true);
  assert.equal(supportsForecastLayout('2.0.0'),true);
  assert.equal(supportsForecastLayout('unknown'),false);
});
