import test from 'node:test';
import assert from 'node:assert/strict';
import {findPlaces} from '../docs/place-search.js';
import {searchPlaces} from '../docs/location.js';
import {catalogRows} from '../docs/regions.js';
import {readFile} from 'node:fs/promises';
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
