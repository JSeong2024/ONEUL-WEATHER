import {mkdir,readFile,writeFile,rename} from 'node:fs/promises';
import {parseOptions} from '../src/options.js';
import {getWeather} from '../src/weather.js';
import {enrichKma} from '../src/kma.js';
import {getAstronomy} from '../src/astronomy.js';
import {renderWeather,cityLayerRequest} from '../src/render.js';
import {createCityLayerLoader,loadCityLayerPair} from '../src/city-layer-loader.js';
import {snapshotWeather,retrieveWeather,updateMetadata} from './refresh-core.js';

const location={lat:'37.506',lon:'127.006',theme:'auto',animated:'true'};
const variants=[
  ['en','Seoul · Seocho-gu',['weather.city.svg','weather.svg'],'city'],
  ['ko','서울시 서초구',['weather.city.ko.svg','weather.ko.svg'],'city'],
  ['en','Seoul · Seocho-gu',['weather.classic.svg'],'classic'],
  ['ko','서울시 서초구',['weather.classic.ko.svg'],'classic']
];
const options=parseOptions(new URLSearchParams({...location,lang:'en'}));
const snapshotPath='docs/live/weather-data.json';
const snapshot=await readFile(snapshotPath,'utf8').then(JSON.parse).catch(()=>null);
const previous=snapshotWeather(snapshot,options);
const result=await retrieveWeather(async()=>enrichKma(options,await getWeather(options),{serviceKey:process.env.KMA_SERVICE_KEY??''}),previous,{onRetry:(attempt,error)=>console.warn('Weather attempt '+attempt+' failed: '+error.message)});
const {weather,fallback}=result;
const renderTime=new Date(),metadata=updateMetadata(weather,renderTime,fallback);
const astronomy=getAstronomy(options,renderTime,true);
variants.push(
  ['en','Seoul · Seocho-gu',['weather.city.noname.svg'],'city','false'],
  ['ko','서울시 서초구',['weather.city.noname.ko.svg'],'city','false']
);
const loader=createCityLayerLoader(path=>readFile(path));
const layerAssets=await loadCityLayerPair(cityLayerRequest(options,weather,renderTime,astronomy),loader);
const results=variants.flatMap(([lang,name,files,style,showName='true'])=>{
  const svg=renderWeather(parseOptions(new URLSearchParams({...location,lang,name,style,showName})),weather,renderTime,style==='classic'?null:astronomy,metadata,style==='city'?layerAssets:{});
  return files.map(file=>({file,svg}));
});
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
