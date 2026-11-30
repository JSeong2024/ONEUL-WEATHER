import {InputError,parseOptions} from './options.js';
import {getWeather,validWeather} from './weather.js';
import {enrichKma} from './kma.js';
import krData from '../docs/locations/kr.json' with {type:'json'};
import {catalogRows,regionName,nearestKoreanRegion} from '../docs/regions.js';
const regions=krData.rows.length?catalogRows(krData):[];
const byCode=new Map(regions.map(row=>[row.code,{...row,name:regionName(row)}]));
import {getAstronomy} from './astronomy.js';
import {renderWeather,renderError} from './render.js';
const svgHeaders={'content-type':'image/svg+xml; charset=utf-8','x-content-type-options':'nosniff','content-security-policy':"default-src 'none'; style-src 'unsafe-inline'; img-src data:"};
const json=(data,status=200,headers={})=>new Response(JSON.stringify(data),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store',...headers}});
export async function handle(request,ctx,{fetcher=fetch,cache=globalThis.caches?.default,limiter=null,upstreamLimiter=null,kmaServiceKey=''}={}) {
  const url=new URL(request.url);
  if(request.method!=='GET') return new Response('Method not allowed',{status:405,headers:{allow:'GET'}});
  if(url.pathname==='/health') return json({status:'ok',version:'1.1.0',rateLimit:!!limiter,metricsTiles:true,cityLayout:true,celestialRenderer:true,skyTrackMinutes:20,tomorrowRow:true,advancedForecast:true},200,{'access-control-allow-origin':'*'});
  if(url.pathname!=='/weather.svg') return json({error:'Not found',endpoint:'/weather.svg'},404);
  if(url.search.length>2048)return json({error:'Query too long'},414);
  let options;
  try{options=parseOptions(url.searchParams,code=>byCode.get(code));}catch(e){if(e instanceof InputError)return json({error:e.message},400);throw e;}
  if(!url.searchParams.has('name')&&!url.searchParams.has('region')){
    const near=nearestKoreanRegion(regions,options);
    if(near){const name=regionName(near);options.name=options.lang==='ko'?name+' 인근':options.lang==='ja'?name+' 付近':'Near '+name;}
  }
  // Cloudflare supplies the client address. Never include it in application logs.
  const client=request.headers.get('CF-Connecting-IP')||'unknown';
  try{
    if(limiter&&!(await limiter.limit({key:client})).success)return json({error:'Too many requests'},429,{'retry-after':'60'});
  }catch{return json({error:'Request limiter unavailable'},503,{'retry-after':'60'});}
  // Cache weather data independently of the display name, theme and language.
  const key=new Request(`${url.origin}/__cache/weather-v10?days=${Math.max(2,options.days)}&lat=${options.lat}&lon=${options.lon}${options.kmaGrid?'&nx='+options.kmaGrid.nx+'&ny='+options.kmaGrid.ny:''}`);
  let weather;
  try{
    try{const hit=await cache?.match(key);if(hit){const candidate=await hit.json();if(validWeather(candidate))weather=candidate;}}catch{/* Cache is optional. */}
    if(!weather){
      // A second, per-location aggregate budget protects upstream cache misses.
      if(upstreamLimiter&&!(await upstreamLimiter.limit({key:'upstream'})).success)return json({error:'Weather request budget temporarily exhausted'},429,{'retry-after':'60'});
      weather=await getWeather(options,fetcher);
      weather=await enrichKma(options,weather,{serviceKey:kmaServiceKey,fetcher,cache,origin:url.origin});
      if(cache&&ctx?.waitUntil){try{ctx.waitUntil(Promise.resolve(cache.put(key,new Response(JSON.stringify(weather),{headers:{'content-type':'application/json','cache-control':weather.air?'public, max-age=600':'public, max-age=60'}}))).catch(()=>{}));}catch{/* Cache writes are optional. */}}
    }
    const now=new Date();
    const astro=options.images===false||options.style==='classic'?null:getAstronomy(options,now,true);
    const svg=renderWeather(options,weather,now,astro);
    const bytes=new TextEncoder().encode(svg);
    const digest=await crypto.subtle.digest('SHA-256',bytes);
    const etag='"'+Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join('')+'"';
    const headers={...svgHeaders,etag,'cache-control':astro?.event&&!astro.event.preview?'public, max-age=60':weather.air?'public, max-age=300':'public, max-age=60'};
    const tags=(request.headers.get('if-none-match')??'').split(',').map(t=>t.trim().replace(/^W\//,''));
    if(tags.includes('*')||tags.includes(etag))return new Response(null,{status:304,headers});
    return new Response(bytes,{headers});
  }catch{return new Response(renderError(options),{status:503,headers:{...svgHeaders,'cache-control':'no-store','retry-after':'60'}});}
}
export default {fetch(request,env,ctx){return handle(request,ctx,{limiter:env?.CLIENT_LIMIT??null,upstreamLimiter:env?.UPSTREAM_LIMIT??null,kmaServiceKey:env?.KMA_SERVICE_KEY??''});}};
