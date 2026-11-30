import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeResults,widgetURL} from '../docs/location.js';
import {placeName,fitPlaceParts} from '../docs/place-name.js';
import {createPreviewEngine} from '../docs/preview-engine.js';
const [ca,fl]=normalizeResults({results:[{name:'Hollywood',admin1:'California',country_code:'US',latitude:34.1,longitude:-118.3},{name:'Hollywood',admin1:'Florida',country_code:'US',latitude:26,longitude:-80.1}]});
test('same locality in two states has distinct default labels and all four modes',()=>{
 assert.equal(placeName(ca,'en'),'California · Hollywood');
 assert.equal(placeName(fl,'en'),'Florida · Hollywood');
 assert.equal(placeName(ca,'en','simple'),'Hollywood');
 assert.equal(placeName(ca,'en','full'),'United States · California · Hollywood');
 const url=widgetURL('https://example.test',{...ca,name:placeName(ca,'en','full'),showName:false});
 assert.equal(url.searchParams.get('showName'),'false');assert.equal(url.searchParams.get('name'),'United States · California · Hollywood');
});
test('Korean catalog retains actual district, deduplicates names and preserves coordinates fallback',()=>{
 const p={countryCode:'KR',regionRow:{province:'충청북도',district:'청주시서원구',town:''}};
 assert.equal(placeName(p,'ko'),'청주시 · 서원구');
 assert.equal(placeName(p,'ko','simple'),'서원구');
 assert.equal(placeName(p,'ko','full'),'대한민국 · 충청북도 · 청주시 · 서원구');
 assert.equal(placeName({name:'Tokyo',adminAreas:['Tokyo'],countryCode:'JP'},'en'),'Japan · Tokyo');
 assert.equal(placeName({lat:1,lon:2},'en'),'1.000, 2.000');
});
test('long names keep the locality and parent within the existing URL length limit',()=>{
 const name=fitPlaceParts(['A very long administrative region with an official name','Hollywood']);
 assert.ok([...name].length<=48);assert.ok(name.endsWith(' · Hollywood'));
 assert.equal(fitPlaceParts(['Tokyo','Tokyo']),'Tokyo');
 const engine=createPreviewEngine(),o=engine.parseOptions(new URLSearchParams({lat:'1',lon:'2',name,style:'classic'}));
 const w={temperature:20,code:0,day:true,time:'2026-12-01T12:00',timezone:'UTC',days:[{date:'2026-12-01'}],hours:[]};
 const svg=engine.renderWeather(o,w);
 assert.ok(svg.includes('>'+name+'</text>'));assert.match(svg,/data-location-name="true"/);
});

import {koreanNodeNames} from '../docs/korean-names.js';
test('verified Korean names use codes rather than ambiguous district strings',()=>{
 const p={countryCode:'KR',regionRow:{code:'1165000000',province:'서울특별시',district:'서초구',town:''}};
 assert.equal(placeName(p,'en'),'Seoul · Seocho-gu');assert.equal(placeName(p,'ja'),'ソウル · 瑞草区');
 assert.equal(placeName({...p,regionRow:{...p.regionRow,code:'2614000000',province:'부산광역시',district:'중구'}},'en'),'Busan · 중구');
 const cheongju={countryCode:'KR',regionRow:{code:'4311200000',province:'충청북도',district:'청주시서원구',town:''}};
 assert.equal(placeName(cheongju,'en'),'Cheongju-si · Seowon-gu');
 assert.equal(placeName(cheongju,'ja'),'清州 · 서원구');
 assert.equal(placeName({...cheongju,regionRow:{...cheongju.regionRow,code:'4311253000',town:'사창동'}},'en'),'Cheongju-si Seowon-gu · 사창동');
 assert.deepEqual(koreanNodeNames(p.regionRow),{local:'서초구',ko:'서초구',en:'Seocho-gu',ja:'瑞草区'});
 assert.deepEqual(koreanNodeNames({...p.regionRow,code:'1114000000'}),{local:'서초구',ko:'서초구'});
});
test('provider labels follow language without changing the original coordinates or identity',()=>{
 const p={...ca,geonameId:123,requestedLanguage:'en',providerNames:{ko:{name:'할리우드',adminAreas:['캘리포니아']}}};
 assert.equal(placeName(p,'ko'),'캘리포니아 · 할리우드');
 assert.equal(placeName(p,'en'),'California · Hollywood');
 assert.equal(placeName(p,'ja'),'California · Hollywood');
 assert.equal(widgetURL('https://example.test',{...p,name:placeName(p,'ko')}).searchParams.get('lat'),'34.1');
});
