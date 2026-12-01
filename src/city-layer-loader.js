import {selectCityLayers,cityLayerFiles} from './city-layers.js';
// Inspect the WebP container and dimensions before embedding. Full decode is checked in the asset QA.
export function validCityLayerBytes(bytes,key){
  if(!(bytes instanceof Uint8Array)||bytes.length<25||bytes.length>1_000_000)return false;
  const ascii=(a,b)=>String.fromCharCode(...bytes.subarray(a,b));
  const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  if(ascii(0,4)!=='RIFF'||ascii(8,12)!=='WEBP'||v.getUint32(4,true)+8!==bytes.length)return false;
  let width,height,alpha=false;
  const tag=ascii(12,16);
  if(tag==='VP8X'&&bytes.length>=30&&v.getUint32(16,true)===10){
    if(bytes[20]&2)return false;
    alpha=!!(bytes[20]&16);width=1+bytes[24]+(bytes[25]<<8)+(bytes[26]<<16);height=1+bytes[27]+(bytes[28]<<8)+(bytes[29]<<16);
  }else if(tag==='VP8L'&&bytes[20]===47){
    const bits=v.getUint32(21,true);width=1+(bits&0x3fff);height=1+((bits>>>14)&0x3fff);alpha=!!(bits&0x10000000);
  }else if(tag==='VP8 '&&bytes.length>=30&&bytes[23]===157&&bytes[24]===1&&bytes[25]===42){
    width=v.getUint16(26,true)&0x3fff;height=v.getUint16(28,true)&0x3fff;
  }else return false;
  return width===880&&height===495&&(!key.endsWith('_landscape')||alpha);
}
// Request-scoped memoization only: never share pending binding I/O across requests.
export function createCityLayerLoader(read){
  const memo=new Map();
  return async key=>{
    if(!Object.hasOwn(cityLayerFiles,key))return null;
    if(!memo.has(key))memo.set(key,(async()=>{
      try{
        const bytes=await read(cityLayerFiles[key]);
        if(!validCityLayerBytes(bytes,key))return null;
        let binary='';for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
        return 'data:image/webp;base64,'+btoa(binary);
      }catch{return null;}
    })());
    return memo.get(key);
  };
}
export function bindingLayerReader(binding,origin){
  return async path=>{
    const response=await binding.fetch(new Request(new URL('/'+path,origin)));
    if(!response.ok||!/^image\/webp(?:;|$)/i.test(response.headers.get('content-type')??''))return null;
    return new Uint8Array(await response.arrayBuffer());
  };
}
// Normally exactly two reads. Retry alternative pairs on missing/corrupt files.
export async function loadCityLayerPair(args,loader){
  if(!loader)return {};
  const failed=new Set(), loaded={};
  for(let i=0;i<=Object.keys(cityLayerFiles).length;i++){
    const selection=selectCityLayers({...args,available:key=>!failed.has(key)});
    if(selection.mode!=='layered')return {};
    const keys=[selection.sky,selection.landscape];
    const values=await Promise.all(keys.map(key=>loaded[key]??loader(key)));
    keys.forEach((key,j)=>{if(values[j])loaded[key]=values[j];else failed.add(key);});
    if(values.every(Boolean))return Object.fromEntries(keys.map((key,j)=>[key,values[j]]));
  }
  return {};
}
