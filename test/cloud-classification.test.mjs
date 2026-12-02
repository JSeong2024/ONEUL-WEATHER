import test from 'node:test';
import assert from 'node:assert/strict';
import {cloudCondition,condition} from '../src/render-format.js';
import {selectCityLayers} from '../src/city-layers.js';

const conditions=[
 ['clear','clear',0],
 ['partly-cloudy','partly-cloudy',2],
 ['mostly-cloudy','overcast',4],
 ['overcast','overcast',0]
];

const times=[
 ['dawn','05:45',false],
 ['day','12:00',true],
 ['dusk','18:15',false],
 ['night','23:00',false]
];

for(const [time,clock,day] of times){
 test('Winter cloud classification: '+time,()=>{
  const localDate=new Date('2026-12-15T'+clock+':00Z');

  for(const [code,[sky,landscape,clouds]] of conditions.entries()){
   assert.equal(cloudCondition(code),sky);

   const r=selectCityLayers({
    weather:{code,day,sunrise:'06:00',sunset:'18:00'},
    kind:condition(code),
    scene:'auto',
    latitude:37,
    localDate
   });

   assert.equal(r.mode,'layered');
   assert.equal(r.time,time);
   assert.equal(r.condition,sky);
   assert.equal(r.cloudCount,clouds);
   assert.equal(
    r.landscape,
    'winter_'+landscape+'_'+time+'_landscape'
   );
  }
 });
}
