import {mkdir,readFile,writeFile,rename} from 'node:fs/promises';
import {parseOptions} from '../src/options.js';
import {getWeather} from '../src/weather.js';
import {enrichKma} from '../src/kma.js';
import {getAstronomy} from '../src/astronomy.js';
import {renderWeather} from '../src/render.js';
import {snapshotWeather,retrieveWeather,updateMetadata} from './refresh-core.js';

const location={lat:'36.625',lon:'127.461',theme:'auto',animated:'true'};
const variants=[['en','Cheongju · Seowon-gu','weather.svg','pixel'],['ko','청주시 서원구','weather.ko.svg','pixel'],['en','Cheongju · Seowon-gu','weather.classic.svg','classic'],['ko','청주시 서원구','weather.classic.ko.svg','classic']];
variants.push(
  ['en','Cheongju · Seowon-gu','weather.city.svg','city'],
  ['ko','청주시 서원구','weather.city.ko.svg','city']
);
const options=parseOptions(new URLSearchParams({...location,lang:'en'}));
const snapshotPath='docs/live/weather-data.json';
const snapshot=await readFile(snapshotPath,'utf8').then(JSON.parse).catch(()=>null);
const previous=snapshotWeather(snapshot,options);
const result=await retrieveWeather(async()=>enrichKma(options,await getWeather(options),{serviceKey:process.env.KMA_SERVICE_KEY??''}),previous,{onRetry:(attempt,error)=>console.warn('Weather attempt '+attempt+' failed: '+error.message)});
const {weather,fallback}=result;
const renderTime=new Date(),metadata=updateMetadata(weather,renderTime,fallback);
const astronomy=getAstronomy({...options,style:'pixel'},renderTime);
const results=variants.map(([lang,name,file,style])=>({file,svg:renderWeather(parseOptions(new URLSearchParams({...location,lang,name,style})),weather,renderTime,style==='classic'?null:astronomy,metadata)}));
await mkdir('docs/live',{recursive:true});
async function publish(path,content){
  if(await readFile(path,'utf8').catch(error=>{if(error.code==='ENOENT')return null;throw error;})===content)return;
  await writeFile(path+'.tmp',content,'utf8');await rename(path+'.tmp',path);
}
for(const {file,svg} of results)await publish('docs/live/'+file,svg);
if(!fallback)await publish(snapshotPath,JSON.stringify({version:1,lat:options.lat,lon:options.lon,weather})+'\n');
console.log('Weather model time: '+weather.time+' '+weather.timezone);
console.log('Image generated: '+metadata.generatedAt+'; model age: '+(metadata.ageMinutes??'unknown')+' min; fallback: '+fallback);
if(metadata.stale)console.warn('::warning::Weather data is stale; the generated images show a freshness warning.');
if(fallback)console.warn('::warning::Weather provider unavailable; using the saved data with its original model timestamp.');
