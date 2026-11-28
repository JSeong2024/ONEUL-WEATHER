import {mkdir,writeFile,rename} from 'node:fs/promises';
import {parseOptions} from '../src/options.js';
import {getWeather} from '../src/weather.js';
import {renderWeather} from '../src/render.js';

const location={lat:'36.625',lon:'127.461',theme:'auto',animated:'true'};
const variants=[['en','Cheongju · Seowon-gu','weather.svg','pixel'],['ko','청주시 서원구','weather.ko.svg','pixel'],['en','Cheongju · Seowon-gu','weather.classic.svg','classic'],['ko','청주시 서원구','weather.classic.ko.svg','classic']];
const weather=await getWeather(parseOptions(new URLSearchParams({...location,lang:'en'})));
await mkdir('docs/live',{recursive:true});
const renderTime=new Date();
const results=variants.map(([lang,name,file,style])=>({file,svg:renderWeather(parseOptions(new URLSearchParams({...location,lang,name,style})),weather,renderTime)}));
for(const {file,svg} of results){
  const path='docs/live/'+file;
  await writeFile(path+'.tmp',svg,'utf8');
  await rename(path+'.tmp',path);
}
console.log('Weather model time: '+weather.time+' '+weather.timezone);
