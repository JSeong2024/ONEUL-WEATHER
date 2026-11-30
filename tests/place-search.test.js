import test from 'node:test';
import assert from 'node:assert/strict';
import {findPlaces} from '../docs/place-search.js';
import {searchPlaces,searchURL,widgetURL,countryCodes} from '../docs/location.js';
import {catalogRows} from '../docs/regions.js';
import {readFile} from 'node:fs/promises';
import {resolveCoordinatePlace} from '../docs/admin-regions.js';
const rows=catalogRows(JSON.parse(await readFile(new URL('../docs/locations/kr.json',import.meta.url),'utf8')));
test('Korean districts preserve official codes and appear even if global search fails',async()=>{
 const r=await findPlaces('서원구','','ko',{load:async()=>rows,remote:async()=>{throw Error('offline');}});
 assert.equal(r.places[0].region.code,'4311200000');assert.equal(r.partial,true);
});
test('country filter does not load Korean catalog for overseas queries',async()=>{
 const r=await findPlaces('체라푼지','IN','ko',{load:()=>{throw Error('not needed');},remote:async(q,c)=>{assert.equal(c,'IN');return [{name:'Cherrapunji',countryCode:'IN',lat:25.3,lon:91.7},{name:'Other',countryCode:'US',lat:0,lon:0}];}});
 assert.deepEqual(r.places.map(p=>p.name),['Cherrapunji']);
});
test('Cherrapunji spelling fallback uses GeoNames search rather than guessed coordinates',async()=>{
 let queried=[];
 const r=await searchPlaces('체라푼지','IN','ko',async url=>{
  const name=url.searchParams.get('name');queried.push(name);
  return Response.json(name==='Cherrapunji'?{results:[{name:'Cherrapunji',country_code:'IN',latitude:25.3,longitude:91.7}]}:{});
 });
 assert.deepEqual(queried,['체라푼지','Cherrapunji']);assert.equal(r[0].countryCode,'IN');
});
test('search never queries for one character and rejects failed searches',async()=>{
 assert.deepEqual(await findPlaces('a','','en',{remote:()=>{throw Error('must not call');}}),{places:[],partial:false});
 await assert.rejects(findPlaces('London','GB','en',{remote:async()=>{throw Error('offline');}}));
 const controller=new AbortController();controller.abort();
 await assert.rejects(findPlaces('London','GB','en',{signal:controller.signal,remote:async()=>[]}),/abort/i);
});

test('exact cross-source matches reuse the Korean result without merging distinct provider IDs',async()=>{
 const row=rows.find(r=>r.code==='4311200000');
 const duplicate={placeId:'geonames:1',name:'청주시 서원구',countryCode:'KR',lat:Number(row.lat.toFixed(3)),lon:Number(row.lon.toFixed(3))};
 const r=await findPlaces('서원구','KR','ko',{load:async()=>rows,remote:async()=>[duplicate]});
 assert.equal(r.places.filter(p=>p.name===duplicate.name).length,1);
 assert.equal(r.places[0].region.code,row.code);
 const distinct=await findPlaces('Tokyo','JP','en',{remote:async()=>[{...duplicate,countryCode:'JP',name:'Tokyo'},{...duplicate,placeId:'geonames:2',countryCode:'JP',name:'Tokyo'}]});
 assert.equal(distinct.places.length,2);
});

test('Chinese name aliases retain country filtering and generate coordinate URLs',async()=>{
 for(const [query,roman] of [['베이징','Beijing'],['北京','Beijing'],['상하이','Shanghai'],['上海','Shanghai'],['广州','Guangzhou'],['深圳','Shenzhen']]){
  const calls=[];
  const remote=(q,c,l)=>searchPlaces(q,c,l,async url=>{
   assert.equal(url.searchParams.get('countryCode'),'CN');calls.push(url.searchParams.get('name'));
   return Response.json(url.searchParams.get('name')===roman?{results:[{id:123,name:roman,country_code:'CN',latitude:39.904,longitude:116.407},{id:124,name:'Other',country_code:'US',latitude:30,longitude:-90}]}:{});
  });
  let catalogCalls=0;
  const result=await findPlaces(query,'CN','ko',{load:async()=>{catalogCalls++;return rows;},remote});
  assert.equal(catalogCalls,0);assert.equal(result.partial,false);assert.equal(result.places.length,1);
  assert.equal(calls[0],query);assert.ok(calls.includes(roman));
  const place=result.places[0];assert.equal(place.countryCode,'CN');assert.equal(place.placeId,'geonames:123');
  const url=widgetURL('https://example.test',place,{regionCodes:true});
  assert.equal(url.searchParams.has('region'),false);assert.equal(url.searchParams.get('lat'),'39.904');
 }
});
test('global search and overseas coordinates do not depend on detailed catalogs',async()=>{
 for(const [code,name,lat,lon] of [['CN','Beijing',39.904,116.407],['US','New York',40.713,-74.006],['CA','Toronto',43.653,-79.383],['GB','London',51.507,-0.128],['IN','Delhi',28.614,77.209],['AU','Sydney',-33.869,151.209]]){
  assert.ok(countryCodes.includes(code));assert.equal(searchURL(name,code).searchParams.get('countryCode'),code);
  assert.equal(searchURL(name).searchParams.has('countryCode'),false);
  const place={name,countryCode:code,lat,lon};let catalogCalls=0;
  const result=await findPlaces(name,code,'en',{load:async()=>{catalogCalls++;return rows;},remote:async()=>[place]});
  assert.deepEqual(result.places,[place]);
  const point={lat,lon};assert.equal(await resolveCoordinatePlace(point,async()=>{catalogCalls++;return rows;}),point);
  assert.equal(catalogCalls,0);
  const url=widgetURL('https://example.test',place,{regionCodes:true});
  assert.equal(url.searchParams.get('lat'),String(lat));assert.equal(url.searchParams.get('lon'),String(lon));assert.equal(url.searchParams.has('region'),false);
 }
});
