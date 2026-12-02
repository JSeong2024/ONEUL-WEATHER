// Browser-only adapter; same selection and validation as Worker and refresh job.
// Session cache is scoped to the fetcher and asset base; only successful reads persist.
const sessions=new WeakMap();
export async function previewLayerAssets(engine,options,weather,date,astro,fetcher,assetBase){
  if(options.style!=='city'||options.images===false||!astro||!fetcher)return {};
  let bases=sessions.get(fetcher);if(!bases){bases=new Map();sessions.set(fetcher,bases);}
  let cache=bases.get(assetBase);if(!cache){cache=new Map();bases.set(assetBase,cache);}
  const read=async path=>{
    if(!path.startsWith('assets/city/layers/'))throw Error('Invalid layer path');
    if(!cache.has(path)){
      const pending=(async()=>{
        const url=new URL(path.slice('assets/'.length),assetBase);
        url.searchParams.set('v','141-wpc1');
        const response=await fetcher(url,{signal:AbortSignal.timeout(10000)});
        if(!response.ok)throw Error('Layer unavailable');
        const bytes=new Uint8Array(await response.arrayBuffer());
        if(!engine.validCityLayerBytes(bytes,path.split('/').at(-1).replace(/\.webp$/,'')))throw Error('Invalid layer');
        return bytes;
      })().catch(()=>{cache.delete(path);return null;});
      cache.set(path,pending);
      while(cache.size>12)cache.delete(cache.keys().next().value);
    }
    return cache.get(path);
  };
  return engine.loadCityLayerPair(engine.cityLayerRequest(options,weather,date,astro),engine.createCityLayerLoader(read));
}
