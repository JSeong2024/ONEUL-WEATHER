import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {catalogRows,regionName,searchKoreanRegions,nearestKoreanRegion} from '../docs/regions.js';
import {parseOptions} from '../src/options.js';
import {widgetURL} from '../docs/location.js';
import {supportsRegionCodes} from '../docs/service.js';
import {handle} from '../src/index.js';

const fixture={version:1,rows:[
 ['4311200000','충청북도','청주시서원구','',69,107,36.637261,127.483289],
 ['4311253000','충청북도','청주시서원구','사창동',68,107,36.630672,127.460944],
 ['1168064000','서울특별시','강남구','역삼1동',61,125,37.492583,127.035144],
 ['3611025000','세종특별자치시','세종특별자치시','조치원읍',66,106,36.604,127.298]
]};
const rows=catalogRows(fixture),lookup=code=>{const row=rows.find(r=>r.code===code);return row?{...row,name:regionName(row)}:null;};
test('KMA labels preserve official names and support three display modes',()=>{
 assert.equal(regionName(rows[1]),'청주시 서원구 사창동');
 assert.equal(regionName(rows[1],'short'),'서원구 사창동');
 assert.equal(regionName(rows[1],'full'),'충청북도 청주시 서원구 사창동');
 assert.equal(regionName(rows[2]),'강남구 역삼1동');
 assert.equal(regionName(rows[3]),'세종시 조치원읍');
 assert.equal(searchKoreanRegions(rows,'청주시 서원구')[0].code,'4311200000');
 assert.equal(searchKoreanRegions(rows,'역삼1동')[0].code,'1168064000');
 assert.equal(nearestKoreanRegion(rows,{lat:36.631,lon:127.461}).code,'4311253000');
 assert.equal(nearestKoreanRegion(rows,{lat:35,lon:129}),null);
 assert.throws(()=>catalogRows({version:1,rows:[]}));
});
test('administrative codes use exact official KMA grid without coordinates in the URL',()=>{
 const values={lat:36.637,lon:127.483,region:'4311200000',lang:'ko'};
 const url=widgetURL('https://example.test',values,{regionCodes:true});
 assert.equal(url.searchParams.get('region'),'4311200000');
 assert.equal(url.searchParams.has('lat'),false);assert.equal(url.searchParams.has('lon'),false);
 const options=parseOptions(url.searchParams,lookup);
 assert.deepEqual(options.kmaGrid,{nx:69,ny:107});
 assert.equal(options.name,'청주시 서원구');
 assert.equal(parseOptions(new URLSearchParams('region=4311200000&name=Custom'),lookup).name,'Custom');
 assert.throws(()=>parseOptions(new URLSearchParams('region=4311200000&lat=0&lon=0'),lookup));
 assert.throws(()=>parseOptions(new URLSearchParams('region=9999999999'),lookup));
 assert.equal(widgetURL('https://example.test',values).searchParams.get('lat'),'36.637');
 assert.equal(supportsRegionCodes('0.7.0'),false);
 assert.equal(supportsRegionCodes('0.7.1'),true);
 assert.equal(supportsRegionCodes('1.0.0'),true);
});
test('tracking parameters are ignored without weakening other validation',()=>{
 const original=parseOptions(new URLSearchParams('lat=0&lon=0&lang=ko'));
 const tracking=parseOptions(new URLSearchParams('lat=0&lon=0&lang=ko&utm_source=chatgpt.com&utm_source=other&fbclid=123'));
 assert.deepEqual(tracking,original);assert.equal(original.name,'선택한 지역');
 for(const query of ['lat=0&lon=0&unknown=x','lat=0&lat=1&lon=0','lat=0&lon=0&style=bad'])assert.throws(()=>parseOptions(new URLSearchParams(query)));
});
test('release catalog contains all 3,839 original KMA rows',async()=>{
 const raw=JSON.parse(await readFile(new URL('../docs/locations/kr.json',import.meta.url),'utf8'));
 assert.equal(raw.sourceSheet,'최종 업데이트 파일_20260930','Upload the generated KMA catalog to docs/locations/kr.json before merging');
 const full=catalogRows(raw);
 assert.equal(full.length,3839);
 assert.equal(new Set(full.map(row=>row.nx+','+row.ny)).size,1632);
 assert.deepEqual(full.find(row=>row.code==='4311200000'),rows[0]);
 assert.deepEqual(full.find(row=>row.code==='4311253000'),rows[1]);
 assert.deepEqual(full.find(row=>row.code==='1168064000'),rows[2]);
 const response=await handle(new Request('https://example.test/weather.svg?region=4311200000&lang=ko&style=classic&utm_source=chatgpt.com'),null,{cache:null,fetcher:async url=>Response.json(url.hostname.startsWith('air-quality')?{current:{pm10:10,pm2_5:5}}:{timezone:'Asia/Seoul',utc_offset_seconds:32400,current:{time:'2026-11-29T12:00',temperature_2m:8,weather_code:0,is_day:1},daily:{time:['2026-11-29','2026-11-30','2026-12-01'],weather_code:[0,0,0]}})});
 assert.equal(response.status,200);assert.match(await response.text(),/청주시 서원구/);
});
test('README coordinate examples use only the public Seoul terminal location',async()=>{
 for(const path of ['../README.md','../docs/README.ko.md']){
  const content=await readFile(new URL(path,import.meta.url),'utf8');
  const example='https://oneul-weather.oneul.workers.dev/weather.svg?lat=37.506&lon=127.006&lang='+ (path.includes('.ko.')?'ko':'en') +'&style=city&showName=false';
  assert.ok(content.includes(example));
  assert.doesNotMatch(content.replaceAll(example,''),/lat=-?\d|lon=-?\d|36\.625|127\.461|YOUR-WORKER\.example\.com/);
  assert.match(content,/region=4311200000/);
 }
});

test('detailed documentation also uses only public coordinate examples',async()=>{
 const jp=JSON.parse(await readFile(new URL('../docs/locations/jp/13.json',import.meta.url),'utf8'));
 const point=jp.nodes.find(n=>n.id==='JP:13104').point;
 const overseas='https://oneul-weather.oneul.workers.dev/weather.svg?lat='+point.lat.toFixed(3)+'&lon='+point.lon.toFixed(3)+'&name=Shinjuku&lang=en&style=city';
 for(const lang of ['en','ko']){
  const content=await readFile(new URL('../docs/guide/parameters'+(lang==='ko'?'.ko':'')+'.md',import.meta.url),'utf8');
  const example='https://oneul-weather.oneul.workers.dev/weather.svg?lat=37.506&lon=127.006&lang='+lang+'&style=city&showName=false';
  assert.ok(content.includes(example));assert.ok(content.includes(overseas));
  assert.doesNotMatch(content.replaceAll(example,'').replaceAll(overseas,''),/lat=-?\d|lon=-?\d|36\.625|127\.461/);
 }
});
