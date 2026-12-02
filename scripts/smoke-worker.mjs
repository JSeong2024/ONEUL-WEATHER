// Opt-in deployment smoke check. No credentials, writes or automatic deployment.
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import pkg from '../package.json' with {type:'json'};
import {endpointOrigin,publicEndpoint} from '../docs/service.js';
import {validWeather} from '../src/weather.js';

export async function smokeWorker(origin,{fetcher=fetch}={}){
 const endpoint=endpointOrigin(origin);
 assert.ok(endpoint,'Expected a public HTTPS Worker origin');
 const get=async(path,accept)=>{
  const response=await fetcher(new URL(path,endpoint),{signal:AbortSignal.timeout(25000),cache:'no-store',headers:{accept}});
  assert.ok(response.ok,path+' HTTP '+response.status);
  return response;
 };
 const health=await (await get('/health?version='+encodeURIComponent(pkg.version),'application/json')).json();
 assert.equal(health.version,pkg.version,'Worker version mismatch');
 assert.equal(health.status,'ok');
 for(const flag of ['weatherJSON','advancedForecast','bannerPlacement','weatherTimeEpoch','uiCustomization'])assert.equal(health[flag],true,flag);
 const query='region=1165000000&lang=ko&days=5&dailyStyle=cards&dailyMode=split';
 const json=await get('/weather.json?'+query,'application/json');
 const data=await json.json();
 assert.ok(validWeather(data.weather)&&data.weather.days.length>=5,'Invalid or incomplete forecast');
 assert.equal(data.stale,false,'Worker returned stale weather');
 assert.ok(Number.isSafeInteger(data.weather.currentEpoch),'Worker epoch data missing');
 const response=await get('/weather.svg?'+query+'&style=city&bannerOutside=weather,metrics&summary=true&sections=details,daily,hourly&titleStyle=signature','image/svg+xml');
 assert.match(response.headers.get('content-type')??'',/image\/svg\+xml/);
 const svg=await response.text();
 assert.match(svg,/data-daily-mode="split"/);
 assert.match(svg,/data-banner-group="weather" data-placement="outside"/);
 assert.match(svg,/data-banner-group="metrics" data-placement="outside"/);
 assert.match(svg,/data-summary-layout="compact"/);
 assert.match(svg,/data-title-style="signature"/);
 assert.doesNotMatch(svg,/data-metric=|id="city-banner-shade"|id="city-reading-shade"/);
 const legacy=await (await get('/weather.svg?region=1165000000&lang=en&style=pixel&days=7&showName=false','image/svg+xml')).text();
 assert.match(legacy,/<svg\b/);
 assert.doesNotMatch(legacy,/data-banner-group="name"/);
 return {version:health.version,forecastDays:data.weather.days.length,svgBytes:Buffer.byteLength(svg),legacyCompatible:true};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{console.log('Worker smoke check passed:',await smokeWorker(process.argv[2]??publicEndpoint));}
 catch(error){console.error('Worker smoke check failed:',error.message);process.exitCode=1;}
}
