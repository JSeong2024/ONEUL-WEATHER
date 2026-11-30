import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {catalogRows} from '../docs/regions.js';
import {adminCountries,availableAdminCountries,readAdminChunk,adminName,createChunkAdapter,
 createAdminStore,koreanAdminIndex,adminPlace,isKoreanCoordinateCandidate,resolveCoordinatePlace,adminStore} from '../docs/admin-regions.js';
import {normalizeResults,widgetURL,searchPlaces} from '../docs/location.js';
import {parseOptions} from '../src/options.js';

const raw=JSON.parse(await readFile(new URL('../docs/locations/kr.json',import.meta.url),'utf8'));
const rows=catalogRows(raw);
const index=koreanAdminIndex(rows);
const source={id:'fixture',version:'1',url:'https://example.test/source',license:'test fixture'};
const node=(id,overrides={})=>({id,level:'prefecture',code:id.slice(3),names:{local:'東京',en:'Tokyo'},point:{lat:35.6,lon:139.7},hasChildren:true,...overrides});
const chunk=(country,parentId,nodes)=>({version:1,country,parentId,source,nodes});

test('detailed administrative selection is limited to South Korea and Japan',()=>{
 assert.deepEqual(availableAdminCountries().map(c=>c.code),['KR','JP']);
 assert.equal(adminCountries.JP.available,true);
 assert.equal(adminCountries.JP.levels[0].key,'prefecture');
});

test('Korean hierarchy preserves every official code and its parent, point and grid',()=>{
 assert.equal(index.children().length,18); // includes both original Ieodo codes
 let count=0;
 for(const row of rows){
  const n=index.get('KR:'+row.code);assert.ok(n);count++;
  assert.equal(n.legacyRow,row);assert.deepEqual(n.point,{lat:row.lat,lon:row.lon});
  assert.deepEqual([n.legacyRow.nx,n.legacyRow.ny],[row.nx,row.ny]);
  assert.ok(index.children(n.parentId).includes(n));
  if(n.parentId)assert.ok(index.get(n.parentId).hasChildren);
 }
 assert.equal(count,3839);
 assert.equal(index.byPath('충청북도','청주시서원구').code,'4311200000');
 assert.equal(index.byPath('충청북도','청주시서원구','사창동').code,'4311253000');
 assert.equal(index.byPath('이어도').code,'5019000000');
 assert.equal(index.get('KR:5019099000').code,'5019099000');
 assert.equal(koreanAdminIndex(rows),index);
});

test('Korean adapter preserves existing region URL and official KMA grid',()=>{
 const n=index.get('KR:4311200000'),p=adminPlace(n);
 assert.equal(p.placeId,'KR:4311200000');assert.equal(p.region,'4311200000');
 const url=widgetURL('https://example.test',{...p,lang:'ko'},{regionCodes:true});
 assert.equal(url.searchParams.get('region'),p.region);
 assert.equal(url.searchParams.has('lat'),false);
 const o=parseOptions(url.searchParams,code=>index.get('KR:'+code)?.legacyRow);
 assert.deepEqual(o.kmaGrid,{nx:69,ny:107});
});

test('chunk validation retains localized names and rejects invalid or cross-country records',()=>{
 const [n]=readAdminChunk(chunk('JP',null,[node('JP:13')]),'JP');
 assert.equal(adminName(n,'en'),'Tokyo');assert.equal(adminName(n,'ko'),'東京');
 assert.equal(n.source.license,'test fixture');
 assert.equal(n.parentId,null);
 assert.throws(()=>readAdminChunk(chunk('JP',null,[node('KR:13')]),'JP'));
 assert.throws(()=>readAdminChunk(chunk('JP',null,[node('JP:index')]),'JP'));
 assert.throws(()=>readAdminChunk(chunk('JP',null,[node('JP:13'),node('JP:13')]),'JP'));
 assert.throws(()=>readAdminChunk(chunk('JP',null,[node('JP:13',{point:{lat:91,lon:0}})]),'JP'));
 assert.throws(()=>readAdminChunk(chunk('JP','JP:13',[node('JP:13')]),'JP','JP:13'));
 assert.throws(()=>readAdminChunk(chunk('JP',null,[node('JP:13',{names:{local:''}})]),'JP'));
 assert.throws(()=>readAdminChunk({...chunk('JP',null,[]),source:{}},'JP'));
 assert.throws(()=>readAdminChunk(chunk('JP',null,[node('JP:13',{point:null,hasChildren:false})]),'JP'));
});

test('country chunks load lazily, share concurrent reads and retry failed chunks',async()=>{
 const calls=[];let fail=true;
 const jp=createChunkAdapter('JP',{fetcher:async url=>{
  calls.push(url.pathname);
  if(url.pathname.endsWith('/index.json'))return Response.json(chunk('JP',null,[node('JP:13')]));
  if(fail){fail=false;return new Response('',{status:503});}
  return Response.json(chunk('JP','JP:13',[node('JP:13104',{level:'municipality',hasChildren:false})]));
 }});
 const store=createAdminStore({JP:jp,KR:async()=>{throw Error('unexpected KR request');}});
 assert.equal(calls.length,0);
 await assert.rejects(store.children('JP','JP:13'));assert.equal(calls.length,0);
 const [a,b]=await Promise.all([store.children('JP'),store.children('JP')]);
 assert.equal(a,b);assert.equal(calls.length,1);
 assert.match(calls[0],/\/locations\/jp\/index\.json$/);
 await assert.rejects(store.children('JP','JP:13'));
 const children=await store.children('JP','JP:13');
 assert.equal(children[0].parentId,'JP:13');assert.equal(calls.length,3);
 assert.match(calls[2],/\/locations\/jp\/13\.json$/);
 await store.children('JP','JP:13');assert.equal(calls.length,3);
 await assert.rejects(store.children('JP','JP:13104'));assert.equal(calls.length,3);
 await assert.rejects(store.children('US'));await assert.rejects(store.children('JP','KR:13'));
 await assert.rejects(store.children('JP','JP:../evil'));assert.equal(calls.length,3);
});

test('overseas coordinate selection never downloads the Korean catalog',async()=>{
 let calls=0;const load=async()=>{calls++;return rows;};
 const jp={lat:35.69,lon:139.69};
 assert.equal(isKoreanCoordinateCandidate(jp),false);
 assert.equal(await resolveCoordinatePlace(jp,load),jp);assert.equal(calls,0);
 const kr={lat:36.631,lon:127.461};
 const p=await resolveCoordinatePlace(kr,load);
 assert.equal(calls,1);assert.equal(p.countryCode,'KR');assert.equal(p.lat,kr.lat);
 assert.equal(p.region,undefined); // coordinate URLs must stay coordinate URLs
 assert.equal(await resolveCoordinatePlace(kr,async()=>{throw Error('offline');}),kr);
});

test('geocoding preserves stable IDs without inventing translations',async()=>{
 const raw={id:1850147,name:'Tokyo',country_code:'JP',latitude:35.69,longitude:139.69,admin1_id:1850144,admin3_id:11};
 const [p]=normalizeResults({results:[raw,{...raw,name:'東京'},{...raw,id:99}]},'ja');
 assert.equal(p.placeId,'geonames:1850147');assert.equal(p.geonameId,1850147);
 assert.deepEqual(p.adminIds,{admin1:1850144,admin3:11});assert.equal(p.requestedLanguage,'ja');
 assert.equal(p.labels,undefined);
 assert.equal(normalizeResults({results:[raw,{...raw,id:99}]}).length,2);
 const result=await searchPlaces('Tokyo','JP','en',async()=>Response.json({results:[raw]}));
 assert.equal(result[0].requestedLanguage,'en');
 const url=widgetURL('https://example.test',{...p,region:'4311200000'},{regionCodes:true});
 assert.equal(url.searchParams.has('region'),false);assert.equal(url.searchParams.get('lat'),'35.69');
 assert.equal(url.searchParams.has('placeId'),false);
});

test('unsupported detailed countries reject catalog requests without network access',async()=>{
 for(const code of ['CN','US','CA','GB','IN','AU']){
  assert.equal(Object.hasOwn(adminCountries,code),false);
  await assert.rejects(adminStore.children(code),/Unsupported administrative region/);
 }
});
