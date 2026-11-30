import test from 'node:test';
import assert from 'node:assert/strict';
import {matchingOptions} from '../docs/searchable-select.js';
const options=['모든 국가','미국','미얀마','일본','대한민국'].map((label,i)=>({label,value:String(i)}));
test('country search immediately filters by one Korean syllable and preserves the original options',()=>{
 assert.deepEqual(matchingOptions(options,'미').map(o=>o.label),['미국','미얀마']);
 assert.equal(matchingOptions(options,'').length,5);
 assert.equal(matchingOptions(options,'없는 나라').length,0);
});
test('local administrative search handles full names and district name prefixes',()=>{
 const districts=['청주시 서원구','청주시 상당구','충주시'].map(label=>({label,value:label}));
 assert.deepEqual(matchingOptions(districts,'서',{words:true}).map(o=>o.label),['청주시 서원구']);
 assert.equal(matchingOptions(districts,'청').length,2);
 assert.equal(matchingOptions([{label:'United States',value:'US'}],'united').length,1);
});
