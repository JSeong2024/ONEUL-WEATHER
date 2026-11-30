// Resolve only the selected GeoNames identity, not another name search.
// Provider results may fall back to a canonical name; they are not certified translations.
import {normalizeResults} from './location.js?v=9';
const languages=new Set(['ko','en','ja']);
const validId=id=>Number.isSafeInteger(id)&&id>0&&id<=2147483647;
export function createPlaceLabelResolver(fetcher=fetch,{now=Date.now,maxEntries=48,ttl=300000}={}){
 const cache=new Map();
 return function lookup(place,lang){
  if(!languages.has(lang)||!validId(place?.geonameId)||place.regionRow||place.adminPath||
     place.labelParts||place.requestedLanguage===lang||place.providerNames?.[lang])return null;
  const key=place.geonameId+'|'+lang+'|'+(place.countryCode||'');
  const hit=cache.get(key);
  if(hit&&now()-hit.time<ttl){cache.delete(key);cache.set(key,hit);return hit.promise;}
  const entry={time:now()};
  const promise=(async()=>{
   try{
    const url=new URL('https://geocoding-api.open-meteo.com/v1/get');
    url.search=new URLSearchParams({id:String(place.geonameId),language:lang,format:'json'});
    const response=await fetcher(url,{signal:AbortSignal.timeout(5000),headers:{accept:'application/json'}});
    if(!response.ok)return null;
    const [result]=normalizeResults({results:[await response.json()]},lang);
    if(!result||result.geonameId!==place.geonameId||place.countryCode&&result.countryCode!==place.countryCode)return null;
    return Object.freeze({name:result.name,adminAreas:Object.freeze([...result.adminAreas])});
   }catch{return null;}
  })().then(result=>{
   // A later explicit language change may retry an unsuccessful lookup.
   if(!result&&cache.get(key)===entry)cache.delete(key);
   return result;
  });
  entry.promise=promise;cache.set(key,entry);
  while(cache.size>maxEntries)cache.delete(cache.keys().next().value);
  return promise;
 };
}
