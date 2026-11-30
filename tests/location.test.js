import test from 'node:test';
import assert from 'node:assert/strict';
import {coordinates,coordinateLabel,displayName,searchURL,normalizeResults,searchPlaces,widgetURL,countryCodes} from '../docs/location.js';
test('coordinate validation matches the Worker precision',()=>{
  assert.deepEqual(coordinates('36.625473','127.461083'),{lat:36.625,lon:127.461});
  assert.equal(coordinateLabel(coordinates(0,0)),'0.000, 0.000');
  assert.deepEqual(coordinates(-90,180),{lat:-90,lon:180});
  for(const pair of [['',0],[null,0],[91,0],[0,-181],[Infinity,0],['0x10',0]])assert.throws(()=>coordinates(...pair));
});
test('search builds a country-filtered multilingual request',()=>{
  const url=searchURL(' 서울 ','KR','ko');
  assert.equal(url.origin,'https://geocoding-api.open-meteo.com');
  assert.equal(url.searchParams.get('name'),'서울');
  assert.equal(url.searchParams.get('countryCode'),'KR');
  assert.equal(url.searchParams.get('language'),'ko');
  assert.equal(searchURL('Tokyo').searchParams.has('countryCode'),false);
  assert.ok(countryCodes.includes('JP')&&countryCodes.includes('US'));
  assert.equal(new Set(countryCodes).size,countryCodes.length);
  assert.throws(()=>searchURL('a'));assert.throws(()=>searchURL('Seoul','ZZ'));
});
test('normalization filters invalid locations and duplicates',()=>{
  const row={name:'청주',latitude:36.62547,longitude:127.46108,admin1:'충청북도',country:'대한민국',country_code:'KR',timezone:'Asia/Seoul'};
  const items=normalizeResults({results:[row,row,{...row,latitude:100},{...row,latitude:null},null,{...row,name:'다른 청주',latitude:35}]});
  assert.equal(items.length,2);
  assert.deepEqual(items[0],{lat:36.625,lon:127.461,name:'청주',context:'충청북도 · 대한민국',countryCode:'KR',countryName:'대한민국',adminAreas:['충청북도'],timezone:'Asia/Seoul'});
  assert.deepEqual(normalizeResults({}),[]);
  assert.equal([...displayName('가'.repeat(60))].length,48);
});
test('search handles success, empty results and provider errors',async()=>{
  assert.deepEqual(await searchPlaces('Seoul','KR','en',async()=>Response.json({})),[]);
  await assert.rejects(searchPlaces('Seoul','KR','en',async()=>new Response('',{status:503})));
  const r=await searchPlaces('Seoul','KR','en',async url=>{assert.equal(url.searchParams.get('countryCode'),'KR');return Response.json({results:[{name:'Seoul',latitude:37.566,longitude:126.978}]});});
  assert.equal(r[0].name,'Seoul');
});
test('widget URL preserves settings and encodes location safely',()=>{
  const url=widgetURL('https://example.workers.dev/path',{lat:36.6254,lon:127.4611,name:'청주시 서원구 & A',lang:'ko',style:'pixel',eclipse:'off'});
  assert.equal(url.pathname,'/weather.svg');
  assert.equal(url.searchParams.get('name'),'청주시 서원구 & A');
  assert.equal(url.searchParams.get('lat'),'36.625');
  assert.equal(url.searchParams.get('eclipse'),'off');
  for(const base of ['javascript:alert(1)','http://example.com','https://user:pass@example.com'])assert.throws(()=>widgetURL(base,{lat:0,lon:0}));
  assert.equal(widgetURL('http://localhost:8787',{lat:0,lon:0}).origin,'http://localhost:8787');
});

import {readFile} from 'node:fs/promises';
test('configurator uses explicit weather-region selection without device geolocation',async()=>{
  const [html,app,i18n]=await Promise.all(['index.html','builder-location.js','translations.js'].map(name=>readFile(new URL('../docs/'+name,import.meta.url),'utf8')));
  assert.doesNotMatch(html,/id="locate"|Use current location/);
  assert.doesNotMatch(app,/navigator\s*\.\s*geolocation|getCurrentPosition\s*\(|watchPosition\s*\(|map\.locate\s*\(|selectionRevision/);
  assert.doesNotMatch(i18n,/\["(?:Use current location|Requesting device location…|Device location|Location permission denied\. Search or enter coordinates\.)",/);
  assert.match(html,/id="location-search" type="search" role="combobox"/);
  assert.match(html,/id="country-filter"/);assert.match(html,/connect-src[^"]*https:\/\/geocoding-api\.open-meteo\.com/);
  assert.match(html,/id="regional-options"/);assert.match(html,/id="open-map"/);
  assert.match(html,/id="lat"/);assert.match(html,/id="lon"/);
  assert.match(app,/map\.on\("click"/);assert.match(app,/mountAdminPicker\(/);assert.match(app,/resolveCoordinatePlace\(/);
});
