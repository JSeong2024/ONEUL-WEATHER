// Browser-side location tools. No persistent storage or automatic location request.
const endpoint='https://geocoding-api.open-meteo.com/v1/search';
export const countryCodes=Object.freeze('AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW'.split(' '));
export function coordinates(lat,lon){
  const parse=(v,max)=>{if(typeof v!=='number'&&(typeof v!=='string'||!v.trim()||! /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(v.trim())))throw Error('Enter valid coordinates.');const n=Number(v);if(!Number.isFinite(n)||Math.abs(n)>max)throw Error('Coordinates are outside the valid range.');return Number(n.toFixed(3));};
  return {lat:parse(lat,90),lon:parse(lon,180)};
}
export function coordinateLabel(point){return point.lat.toFixed(3)+', '+point.lon.toFixed(3);}
export function displayName(value){return [...String(value??'').normalize('NFC').replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069\ufffe\uffff]/gu,'').trim()].slice(0,48).join('');}
export function searchURL(query,country='',lang='en'){
  const name=String(query).trim();
  if([...name].length<2||[...name].length>100)throw Error('Enter a place name with 2–100 characters.');
  if(country&&!countryCodes.includes(country))throw Error('Select a valid country.');
  const url=new URL(endpoint);
  url.search=new URLSearchParams({name,count:'20',language:['en','ko','ja'].includes(lang)?lang:'en',format:'json',...(country?{countryCode:country}:{})}).toString();
  return url;
}
export function normalizeResults(data){
  const result=[],seen=new Set();
  if(!Array.isArray(data?.results))return result;
  for(const item of data.results.slice(0,100)){
    if(!item||typeof item.name!=='string'||!Number.isFinite(item.latitude)||!Number.isFinite(item.longitude))continue;
    let point;try{point=coordinates(item.latitude,item.longitude);}catch{continue;}
    const name=displayName(item.name);if(!name)continue;
    const text=v=>typeof v==='string'?v.trim().slice(0,120):'';
    const admin=[item.admin4,item.admin3,item.admin2,item.admin1,item.country].map(text).filter(Boolean);
    const context=[...new Set(admin.filter(v=>v!==name))].join(' · ');
    const key=[name,point.lat,point.lon,context].join('|');if(seen.has(key))continue;seen.add(key);
    result.push({...point,name,context,countryCode:text(item.country_code),timezone:text(item.timezone)});
    if(result.length===20)break;
  }
  return result;
}
export async function searchPlaces(query,country,lang,fetcher=fetch,signal=undefined){
  const url=searchURL(query,country,lang);
  const timeout=AbortSignal.timeout(8000);
  const response=await fetcher(url,{signal:signal?AbortSignal.any([signal,timeout]):timeout,headers:{accept:'application/json'}});
  if(!response.ok)throw Error('Location search is temporarily unavailable.');
  return normalizeResults(await response.json());
}
export function widgetURL(endpoint,values){
  const base=new URL(endpoint);
  if(base.protocol!=='https:'&&!(base.protocol==='http:'&&['localhost','127.0.0.1'].includes(base.hostname)))throw Error('Use an HTTPS Worker URL.');
  if(base.username||base.password)throw Error('Do not include credentials in the URL.');
  const point=coordinates(values.lat,values.lon),url=new URL('/weather.svg',base.origin);
  for(const key of ['lat','lon','name','lang','unit','theme','animated','style','scene','eclipse','layout','days','hours','sections','motion','bg','fg','accent']){
    if(['bg','fg','accent'].includes(key)&&values.theme!=='custom')continue;
    const v=key==='lat'||key==='lon'?String(point[key]):key==='name'?displayName(values.name):String(values[key]??'');
    if(v)url.searchParams.set(key,v);
  }
  return url;
}
