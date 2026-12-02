import {InputError,parseOptions} from './options.js';
import pkg from '../package.json' with {type:'json'};
import {getWeather,validWeather,sameForecastDay} from './weather.js';
import {enrichKma} from './kma.js';
import krData from '../docs/locations/kr.json' with {type:'json'};
import {catalogRows,regionName,nearestKoreanRegion} from '../docs/regions.js';
const regions=krData.rows.length?catalogRows(krData):[];
const byCode=new Map(regions.map(row=>[row.code,{...row,name:regionName(row)}]));
import {getAstronomy} from './astronomy.js';
import {renderWeather,renderError,cityLayerRequest} from './render.js';
import {createCityLayerLoader,bindingLayerReader,loadCityLayerPair} from './city-layer-loader.js';
const svgHeaders={'content-type':'image/svg+xml; charset=utf-8','x-content-type-options':'nosniff','content-security-policy':"default-src 'none'; style-src 'unsafe-inline'; img-src data:"};
const json=(data,status=200,headers={})=>new Response(JSON.stringify(data),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store',...headers}});
// In-flight sharing is local to an isolate. Cache API handles subsequent requests.
const pendingByFetcher=new WeakMap();
function pendingFor(fetcher){let m=pendingByFetcher.get(fetcher);if(!m){m=new Map();pendingByFetcher.set(fetcher,m);}return m;}
const cors={'access-control-allow-origin':'*'};
const forecastCount=o=>Math.max(2,o.days??2);
const weatherKey=(origin,o,count,kmaEnabled)=>new Request(origin+'/__cache/weather-v12?days='+count+'&kma='+Number(kmaEnabled)+'&lat='+o.lat+'&lon='+o.lon+(o.kmaGrid?'&nx='+o.kmaGrid.nx+'&ny='+o.kmaGrid.ny:''));
async function readWeather(cache,key,minimum){try{const hit=await cache?.match(key);if(hit){const value=await hit.json();if(validWeather(value)&&value.days.length>=minimum&&sameForecastDay(value))return value;}}catch{}return null;}
function writeWeather(cache,ctx,key,weather,ttl){if(cache&&ctx?.waitUntil)try{ctx.waitUntil(Promise.resolve(cache.put(key,new Response(JSON.stringify(weather),{headers:{'content-type':'application/json','cache-control':'public, max-age='+ttl}}))).catch(()=>{}));}catch{}}
export async function handle(request,ctx,{fetcher=fetch,cache=globalThis.caches?.default,limiter=null,upstreamLimiter=null,kmaServiceKey='',assetBinding=null}={}) {
  const url=new URL(request.url);
  if(request.method!=='GET') return new Response('Method not allowed',{status:405,headers:{allow:'GET'}});
  if(url.pathname==='/health') return json({status:'ok',version:pkg.version,rateLimit:!!limiter,metricsTiles:true,cityLayout:true,celestialRenderer:true,skyTrackMinutes:20,tomorrowRow:true,advancedForecast:true,bannerPlacement:true,weatherJSON:true,weatherTimeEpoch:true,cityLayerStaticAssets:!!assetBinding,uiCustomization:true},200,{'access-control-allow-origin':'*'});
  const dataRequest=url.pathname==='/weather.json';
  const error=(data,status,headers={})=>json(data,status,{...(dataRequest?cors:{}),...headers});
  if(!dataRequest&&url.pathname!=='/weather.svg') return json({error:'Not found',endpoint:'/weather.svg'},404);
  if(url.search.length>2048)return error({error:'Query too long'},414);
  let options;
  try{options=parseOptions(url.searchParams,code=>byCode.get(code));}catch(e){if(e instanceof InputError)return error({error:e.message},400);throw e;}
  if(!dataRequest&&!url.searchParams.has('name')&&!url.searchParams.has('region')){
    const near=nearestKoreanRegion(regions,options);
    if(near){const name=regionName(near);options.name=options.lang==='ko'?name+' 인근':options.lang==='ja'?name+' 付近':'Near '+name;}
  }
  // Cloudflare supplies the client address. Never include it in application logs.
  const client=request.headers.get('CF-Connecting-IP')||'unknown';
  try{
    if(limiter&&!(await limiter.limit({key:client})).success)return error({error:'Too many requests'},429,{'retry-after':'60'});
  }catch{return error({error:'Request limiter unavailable'},503,{'retry-after':'60'});}
  const count=forecastCount(options),pending=pendingFor(fetcher);
  let weather,stale=false;
  try{
    // Prefer exact data, then reuse a larger cached forecast for the same region.
    for(let days=count;days<=5&&!weather;days++)weather=await readWeather(cache,weatherKey(url.origin,options,days,Boolean(kmaServiceKey)),count);
    if(!weather){
      const prefix=weatherKey(url.origin,options,count,Boolean(kmaServiceKey)).url.replace(/days=\d+&/,'days=*&')+'|'+Boolean(kmaServiceKey);
      const existing=pending.get(prefix);
      const recover=async err=>{
        if(err?.status===429)throw err;
        for(let days=count;days<=5&&!weather;days++)weather=await readWeather(cache,new Request(weatherKey(url.origin,options,days,Boolean(kmaServiceKey)).url+'&fallback=1'),count);
        if(!weather)throw err;stale=true;return weather;
      };
      if(existing&&existing.count>=count)weather=await existing.promise.catch(recover);
      else{
        const task=(async()=>{
            if(upstreamLimiter&&!(await upstreamLimiter.limit({key:'upstream'})).success)throw Object.assign(Error('Weather request budget temporarily exhausted'),{status:429,budget:true});
            const raw=await enrichKma(options,await getWeather(options,fetcher),{serviceKey:kmaServiceKey,fetcher,cache,origin:url.origin});
            const {forecastHours,...normalized}=raw;
            if(!validWeather(normalized))throw Error('Invalid weather response');
            const key=weatherKey(url.origin,options,count,Boolean(kmaServiceKey));
            writeWeather(cache,ctx,new Request(key.url+'&fallback=1'),normalized,1800);
            writeWeather(cache,ctx,key,normalized,normalized.air?600:60);
            return normalized;
          })();
          pending.set(prefix,{count,promise:task});
          try{weather=await task.catch(recover);}finally{if(pending.get(prefix)?.promise===task)pending.delete(prefix);}
      }
    }
    if(dataRequest)return json({weather,stale},200,cors);
    const now=new Date();
    const astro=options.images===false||options.style==='classic'?null:getAstronomy(options,now,true);
    const metadata=stale?{generatedAt:now.toISOString().slice(0,16).replace('T',' ')+' UTC',stale:true,fallback:true}:null;
    const layers=options.style==='city'&&options.images!==false&&assetBinding
      ? await loadCityLayerPair(cityLayerRequest(options,weather,now,astro),createCityLayerLoader(bindingLayerReader(assetBinding,url.origin))) : {};
    const svg=renderWeather(options,weather,now,astro,metadata,layers);
    const bytes=new TextEncoder().encode(svg);
    const digest=await crypto.subtle.digest('SHA-256',bytes);
    const etag='"'+Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join('')+'"';
    const headers={...svgHeaders,etag,'cache-control':stale?'no-store':astro?.event&&!astro.event.preview?'public, max-age=60':weather.air?'public, max-age=300':'public, max-age=60'};
    const tags=(request.headers.get('if-none-match')??'').split(',').map(t=>t.trim().replace(/^W\//,''));
    if(tags.includes('*')||tags.includes(etag))return new Response(null,{status:304,headers});
    return new Response(bytes,{headers});
  }catch(err){if(err?.budget)return error({error:'Weather request budget temporarily exhausted'},429,{'retry-after':'60'});if(dataRequest&&err?.status===429)return error({error:'Weather provider rate limit reached'},429,{'retry-after':'60'});if(dataRequest)return error({error:'Weather data unavailable'},503,{'retry-after':'60'});return new Response(renderError(options),{status:503,headers:{...svgHeaders,'cache-control':'no-store','retry-after':'60'}});}
}
export default {fetch(request,env,ctx){return handle(request,ctx,{limiter:env?.CLIENT_LIMIT??null,upstreamLimiter:env?.UPSTREAM_LIMIT??null,kmaServiceKey:env?.KMA_SERVICE_KEY??'',assetBinding:env?.ASSETS??null});}};
