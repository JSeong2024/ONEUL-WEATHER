import test from 'node:test';
import assert from 'node:assert/strict';
import {createPlaceLabelResolver} from '../docs/place-labels.js';
const place={geonameId:1816670,countryCode:'CN',requestedLanguage:'en',name:'Beijing',lat:39.904,lon:116.407};
const response=(overrides={})=>Response.json({id:1816670,country_code:'CN',name:'베이징',latitude:39.9,longitude:116.4,admin1:'베이징시',...overrides});
test('selected stable ID lookup is lazy, shared, language scoped and bounded',async()=>{
 let calls=0,time=0;
 const resolve=createPlaceLabelResolver(async url=>{
  calls++;assert.equal(url.pathname,'/v1/get');assert.equal(url.searchParams.get('id'),'1816670');
  return response();
 },{now:()=>time,ttl:100,maxEntries:2});
 assert.equal(resolve(place,'en'),null);
 assert.equal(resolve({...place,adminPath:[{local:'北京'}]},'ko'),null);
 assert.equal(resolve({...place,regionRow:{}},'ja'),null);
 assert.equal(resolve({lat:0,lon:0},'ko'),null);
 assert.equal(resolve(place,'fr'),null);assert.equal(calls,0);
 const first=resolve(place,'ko');assert.equal(first,resolve(place,'ko'));
 assert.deepEqual(await first,{name:'베이징',adminAreas:['베이징시']});assert.equal(calls,1);
 await resolve(place,'ko');assert.equal(calls,1);
 await resolve(place,'ja');assert.equal(calls,2);
 time=101;await resolve(place,'ko');assert.equal(calls,3);
 assert.equal(resolve({...place,providerNames:{ko:{name:'베이징'}}},'ko'),null);
});
test('lookup rejects wrong identity and country, permits retry and preserves fallback',async()=>{
 let calls=0;const values=[()=>response({id:999}),()=>response({country_code:'US'}),()=>new Response('',{status:503}),()=>response()];
 const resolve=createPlaceLabelResolver(async()=>values[calls++]());
 for(let i=0;i<3;i++)assert.equal(await resolve(place,'ko'),null);
 assert.equal((await resolve(place,'ko')).name,'베이징');assert.equal(calls,4);
 assert.equal(place.name,'Beijing');assert.equal(place.lat,39.904);
});
