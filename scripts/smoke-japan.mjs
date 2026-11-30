// Live service smoke check; intentionally separate from fixture tests.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {validWeather} from '../src/weather.js';
const origin='https://oneul-weather.oneul.workers.dev';
for(const [pref,id] of [['01','01100'],['13','13104'],['26','26100'],['27','27100'],['40','40130'],['47','47201']]){
 const data=JSON.parse(await readFile(new URL('../docs/locations/jp/'+pref+'.json',import.meta.url),'utf8'));
 const n=data.nodes.find(n=>n.id==='JP:'+id);
 assert.ok(n);
 const query=new URLSearchParams({lat:n.point.lat.toFixed(3),lon:n.point.lon.toFixed(3),days:'2',lang:'ja',name:n.names.local});
 const res=await fetch(origin+'/weather.json?'+query,{signal:AbortSignal.timeout(25000)});
 assert.ok(res.ok,id+' HTTP '+res.status);
 const {weather,stale}=await res.json();
 assert.ok(validWeather(weather),id+' invalid weather');
 assert.equal(weather.timezone,'Asia/Tokyo');assert.equal(Boolean(weather.kmaUsed),false);assert.equal(stale,false);
 if(id==='13104'){
  for(const style of ['city','classic']){
   const svg=await fetch(origin+'/weather.svg?'+query+'&style='+style,{signal:AbortSignal.timeout(25000)});
   assert.ok(svg.ok);assert.match(svg.headers.get('content-type')??'',/image\/svg\+xml/);
   assert.match(await svg.text(),/新宿区/);
  }
 }
 console.log('JP_LIVE',id,n.names.local,res.status,weather.timezone,'KMA='+Boolean(weather.kmaUsed));
}
