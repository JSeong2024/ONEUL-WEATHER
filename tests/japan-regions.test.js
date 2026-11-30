import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {readAdminChunk,createChunkAdapter,createAdminStore,adminPlace,adminName} from '../docs/admin-regions.js';
import {placeName} from '../docs/place-name.js';
import {widgetURL} from '../docs/location.js';
import {matchingOptions} from '../docs/searchable-select.js';
const root=new URL('../docs/locations/jp/',import.meta.url);
const read=async name=>JSON.parse(await readFile(new URL(name+'.json',root),'utf8'));
const manifest=await read('manifest');
const cases=[
 ['01','01100','札幌市','삿포로시','Sapporo','Hokkaido'],
 ['13','13104','新宿区','신주쿠구','Shinjuku','Tokyo'],
 ['26','26100','京都市','교토시','Kyoto','Kyoto'],
 ['27','27100','大阪市','오사카시','Osaka','Osaka'],
 ['40','40130','福岡市','후쿠오카시','Fukuoka','Fukuoka'],
 ['47','47201','那覇市','나하시','Naha','Okinawa']
];
const pref=readAdminChunk(await read('index'),'JP');
test('Japanese catalog covers all official snapshot rows and a connected hierarchy',async()=>{
 const files=(await readdir(root)).filter(n=>n.endsWith('.json')&&n!=='manifest.json');
 assert.equal(files.length,manifest.chunks);
 assert.equal(pref.length,47);
 assert.equal(manifest.municipalityRows,1918);
 assert.deepEqual(manifest.missingCoordinates,[]);
 const visited=new Set(),ids=new Set(),codes=new Set();
 let municipalities=0,wards=0;
 async function walk(key,parentId=null){
  assert.ok(!visited.has(key));visited.add(key);
  const nodes=readAdminChunk(await read(key),'JP',parentId);
  for(const n of nodes){
   assert.ok(!ids.has(n.id)&&!codes.has(n.code));ids.add(n.id);codes.add(n.code);
   assert.match(n.code,/^\d{6}$/);
   const d=[...n.code].map(Number);
   assert.equal((11-d.slice(0,5).reduce((s,v,i)=>s+v*(6-i),0)%11)%10,d[5]);
   assert.ok(n.point&&n.point.lat>=20&&n.point.lat<=46&&n.point.lon>=122&&n.point.lon<=155);
   assert.equal(n.source.id,'JP-DigitalAgency-ABR');
   assert.ok(n.names.local&&n.names.en);
   if(n.level==='municipality')municipalities++;
   if(n.level==='subdivision')wards++;
   if(parentId)assert.equal(n.id.slice(0,5),parentId.slice(0,5));
   if(n.hasChildren)await walk(n.id.slice(3),n.id);
  }
 }
 await walk('index');
 assert.equal(visited.size,files.length);
 assert.equal(municipalities,1747);assert.equal(wards,171);
 assert.equal(ids.size,1965);
 const bytes=await Promise.all(files.map(n=>readFile(new URL(n,root)).then(b=>b.length)));
 assert.equal(bytes.reduce((a,b)=>a+b,0),manifest.bytes);
});
test('six representative locations retain names, coordinates and compatible URLs',async()=>{
 for(const [p,id,ja,ko,en,parent] of cases){
  const province=pref.find(n=>n.id==='JP:'+p);
  const node=readAdminChunk(await read(p),'JP',province.id).find(n=>n.id==='JP:'+id);
  assert.ok(node,id);assert.equal(adminName(node,'ja'),ja);assert.equal(adminName(node,'ko'),ko);assert.equal(adminName(node,'en'),en);
  const place=adminPlace(node,[province,node]);
  assert.equal(placeName(place,'ko','simple'),ko);
  assert.equal(placeName(place,'ja','simple'),ja);
  assert.equal(placeName(place,'en','simple'),en);
  assert.equal(placeName(place,'en'),parent===en?en:parent+' · '+en);
  assert.match(placeName(place,'en','full'),/^Japan · /);
  const url=widgetURL('https://example.test',{...place,lang:'ja',name:placeName(place,'ja')},{regionCodes:true});
  assert.ok(url.searchParams.has('lat')&&url.searchParams.has('lon'));
  assert.equal(url.searchParams.has('region'),false);
 }
});
test('Japanese chunks are requested only for the selected prefecture and ward parent',async()=>{
 const calls=[];
 const jp=createChunkAdapter('JP',{fetcher:async url=>{
  calls.push(url.pathname.split('/').at(-1));return Response.json(await read(calls.at(-1).slice(0,-5)));
 }});
 const store=createAdminStore({JP:jp,KR:()=>{throw Error('KR must not load');}});
 assert.deepEqual(calls,[]);
 const roots=await store.children('JP');
 const hokkaido=roots.find(n=>n.id==='JP:01');
 const cities=await store.children('JP',hokkaido.id);
 const sapporo=cities.find(n=>n.id==='JP:01100');
 const wards=await store.children('JP',sapporo.id);
 assert.equal(wards.length,10);assert.ok(wards.some(n=>n.names.local==='中央区'));
 await store.children('JP',hokkaido.id);
 assert.deepEqual(calls,['index.json','01.json','01100.json']);
});
test('local dropdown search accepts names and readings without extra requests',()=>{
 const tokyo=pref.find(n=>n.id==='JP:13');
 const options=[{label:adminName(tokyo,'ko'),aliases:[...Object.values(tokyo.names),...tokyo.aliases]}];
 for(const query of ['도','東','Tokyo','トウ'])assert.equal(matchingOptions(options,query).length,1,query);
});
