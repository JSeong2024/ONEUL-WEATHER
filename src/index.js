import {InputError,parseOptions} from './options.js';
import {getWeather,validWeather} from './weather.js';
import {getAstronomy} from './astronomy.js';
import {renderWeather,renderError} from './render.js';
const svgHeaders={'content-type':'image/svg+xml; charset=utf-8','x-content-type-options':'nosniff','content-security-policy':"default-src 'none'; style-src 'unsafe-inline'; img-src data:"};
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store'}});
export async function handle(request,ctx,{fetcher=fetch,cache=globalThis.caches?.default}={}) {
  const url=new URL(request.url);
  if(request.method!=='GET') return new Response('Method not allowed',{status:405,headers:{allow:'GET'}});
  if(url.pathname==='/health') return json({status:'ok',version:'0.4.1'});
  if(url.pathname!=='/weather.svg') return json({error:'Not found',endpoint:'/weather.svg'},404);
  let options;
  try{options=parseOptions(url.searchParams);}catch(e){if(e instanceof InputError)return json({error:e.message},400);throw e;}
  // Cache weather data independently of the display name, theme and language.
  const key=new Request(`${url.origin}/__cache/weather-v4?lat=${options.lat}&lon=${options.lon}`);
  let weather;
  try{
    try{const hit=await cache?.match(key);if(hit){const candidate=await hit.json();if(validWeather(candidate))weather=candidate;}}catch{/* Cache is optional. */}
    if(!weather){
      weather=await getWeather(options,fetcher);
      if(cache&&ctx?.waitUntil){try{ctx.waitUntil(Promise.resolve(cache.put(key,new Response(JSON.stringify(weather),{headers:{'content-type':'application/json','cache-control':weather.air?'public, max-age=600':'public, max-age=60'}}))).catch(()=>{}));}catch{/* Cache writes are optional. */}}
    }
    const now=new Date();
    const astro=options.style==='pixel'?getAstronomy(options,now):null;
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
export default {fetch(request,env,ctx){return handle(request,ctx);}};
