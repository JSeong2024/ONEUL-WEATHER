import {InputError,parseOptions} from './options.js';
import {getWeather} from './weather.js';
import {renderWeather,renderError} from './render.js';
const svgHeaders={'content-type':'image/svg+xml; charset=utf-8','x-content-type-options':'nosniff','content-security-policy':"default-src 'none'; style-src 'unsafe-inline'; img-src data:"};
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store'}});
export async function handle(request,ctx,{fetcher=fetch,cache=globalThis.caches?.default}={}) {
  const url=new URL(request.url);
  if(request.method!=='GET') return new Response('Method not allowed',{status:405,headers:{allow:'GET'}});
  if(url.pathname==='/health') return json({status:'ok',version:'0.3.1'});
  if(url.pathname!=='/weather.svg') return json({error:'Not found',endpoint:'/weather.svg'},404);
  let options;
  try{options=parseOptions(url.searchParams);}catch(e){if(e instanceof InputError)return json({error:e.message},400);throw e;}
  // Cache weather data independently of the display name, theme and language.
  const key=new Request(`${url.origin}/__cache/weather-v3?lat=${options.lat}&lon=${options.lon}`);
  let weather;
  try{
    try{const hit=await cache?.match(key);if(hit)weather=await hit.json();}catch{/* Cache is optional. */}
    if(!weather){
      weather=await getWeather(options,fetcher);
      if(cache&&ctx?.waitUntil)ctx.waitUntil(cache.put(key,new Response(JSON.stringify(weather),{headers:{'content-type':'application/json','cache-control':'public, max-age=600'}})).catch(()=>{}));
    }
    return new Response(renderWeather(options,weather),{headers:{...svgHeaders,'cache-control':'public, max-age=300'}});
  }catch{return new Response(renderError(options),{status:503,headers:{...svgHeaders,'cache-control':'no-store','retry-after':'60'}});}
}
export default {fetch(request,env,ctx){return handle(request,ctx);}};
