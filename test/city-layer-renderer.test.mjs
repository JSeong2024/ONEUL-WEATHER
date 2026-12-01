import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {cityLayerFiles} from '../src/city-layers.js';
import {resolveCityScene,composeLayeredCity,renderLayerClouds} from '../src/city-layer-renderer.js';
const assets=Object.fromEntries(Object.entries(cityLayerFiles).map(([k,p])=>[k,'data:image/webp;base64,'+readFileSync(p).toString('base64')]));
for(const t of ['day','night'])for(const k of ['soft','wispy'])assets[`cloud-${k}-${t}`]='data:image/webp;base64,TEST';
const date=new Date('2026-12-15T12:00:00Z'),weather={day:true},options={lat:37,animated:true};
for(let kind=0;kind<=8;kind++)test('render order and count '+kind,()=>{
 const selection=resolveCityScene(weather,kind,'auto',assets,options,date);
 const out=composeLayeredCity({selection,assets,weather,options,date,stars:'<stars/>',meteor:'<meteor/>',celestial:'<celestial/>',foreground:'<foreground/>',shade:'<shade/>'});
 if(kind===3)return assert.equal(out,null);
 const markers=['data-city-layer="sky"','<stars/>','<meteor/>','<celestial/>',...(kind===1||kind===2?['data-city-effect="clouds"']:[]),'data-city-layer="landscape"','<foreground/>','<shade/>'];
 let prev=-1;for(const m of markers){const index=out.indexOf(m);assert.ok(index>prev,m);prev=index;}
 assert.equal((out.match(/data-city-cloud=/g)||[]).length,kind===1?2:kind===2?4:0);
});
test('motion off and cloud option off',()=>{for(const o of [{animated:false},{animated:true,motion:['celestial']}])assert.equal(renderLayerClouds({cloudCount:4},weather,o,assets,date),'')});
test('missing layer and dust fallback',()=>{for(const [a,s] of [[{},'auto'],[assets,'dust']])assert.equal(resolveCityScene(weather,1,s,a,options,date).mode,'legacy')});
test('cloud phase uses date and slows with count',()=>{const a=renderLayerClouds({cloudCount:2},weather,options,assets,date),b=renderLayerClouds({cloudCount:4},weather,options,assets,date);assert.match(a,/108s/);assert.match(b,/237s/);assert.notEqual(a,renderLayerClouds({cloudCount:2},weather,options,assets,new Date(+date+1000)))});
