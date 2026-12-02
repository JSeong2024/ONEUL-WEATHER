// Browser-side weather region selection. No device location collection or persistent location settings.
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
export function normalizeResults(data,requestedLanguage){
  const result=[],seen=new Set();
  if(!Array.isArray(data?.results))return result;
  for(const item of data.results.slice(0,100)){
    if(!item||typeof item.name!=='string'||!Number.isFinite(item.latitude)||!Number.isFinite(item.longitude))continue;
    let point;try{point=coordinates(item.latitude,item.longitude);}catch{continue;}
    const name=displayName(item.name);if(!name)continue;
    const text=v=>typeof v==='string'?v.trim().slice(0,120):'';
    const admin=[item.admin4,item.admin3,item.admin2,item.admin1,item.country].map(text).filter(Boolean);
    const context=[...new Set(admin.filter(v=>v!==name))].join(' · ');
    const geonameId=Number.isSafeInteger(item.id)&&item.id>0?item.id:null;
    const key=geonameId?'geonames:'+geonameId:[name,point.lat,point.lon,context].join('|');if(seen.has(key))continue;seen.add(key);
    result.push({...point,name,context,countryCode:text(item.country_code),countryName:text(item.country),adminAreas:[item.admin1,item.admin2,item.admin3,item.admin4].map(text).filter(Boolean),timezone:text(item.timezone),...(geonameId?{placeId:'geonames:'+geonameId,geonameId,adminIds:Object.fromEntries([1,2,3,4].filter(n=>Number.isSafeInteger(item['admin'+n+'_id'])&&item['admin'+n+'_id']>0).map(n=>['admin'+n,item['admin'+n+'_id']])),...(['ko','en','ja'].includes(requestedLanguage)?{requestedLanguage}:{})}:{})});
    if(result.length===20)break;
  }
  return result;
}
// Local short names can miss the provider's exact-match index. Retry known aliases.
const aliases={
  KR:{서울:['서울특별시','Seoul'],부산:['부산광역시','Busan'],대구:['대구광역시','Daegu'],인천:['인천광역시','Incheon'],광주:['광주광역시','Gwangju'],대전:['대전광역시','Daejeon'],울산:['울산광역시','Ulsan'],세종:['세종특별자치시','Sejong'],청주:['청주시','Cheongju'],수원:['수원시','Suwon'],전주:['전주시','Jeonju'],제주:['제주시','Jeju'],춘천:['춘천시','Chuncheon'],포항:['포항시','Pohang'],창원:['창원시','Changwon'],천안:['천안시','Cheonan'],충주:['충주시','Chungju'],원주:['원주시','Wonju'],강릉:['강릉시','Gangneung'],목포:['목포시','Mokpo'],여수:['여수시','Yeosu'],구미:['구미시','Gumi'],안동:['안동시','Andong']},
  JP:{東京:['東京都','Tokyo'],大阪:['大阪市','Osaka'],京都:['京都市','Kyoto'],札幌:['札幌市','Sapporo'],福岡:['福岡市','Fukuoka'],名古屋:['名古屋市','Nagoya'],横浜:['横浜市','Yokohama'],도쿄:['Tokyo'],오사카:['Osaka'],교토:['Kyoto'],후쿠오카:['Fukuoka']},
  CN:{北京:['北京市','Beijing'],上海:['上海市','Shanghai'],广州:['广州市','Guangzhou'],深圳:['深圳市','Shenzhen'],베이징:['Beijing'],상하이:['Shanghai']},
  US:{뉴욕:['New York'],시카고:['Chicago'],보스턴:['Boston']},
  GB:{런던:['London']},FR:{파리:['Paris']},IN:{체라푼지:['Cherrapunji','Sohra'],체라푼지이:['Cherrapunji']}
};
export function searchCandidates(query,country,lang){
  const q=String(query).trim().normalize('NFC');
  const native=/[\uac00-\ud7a3]/u.test(q)?'ko':/[\u3040-\u30ff]/u.test(q)?'ja':lang;
  const list=[[q,native]];
  for(const [code,table] of Object.entries(aliases))if(!country||country===code)for(const alias of (Object.hasOwn(table,q)?table[q]:[])){list.push([alias,/[A-Za-z]/.test(alias)?lang:native]);if(/[A-Za-z]/.test(alias)&&lang!=='en')list.push([alias,'en']);}
  if(/^[\uac00-\ud7a3]{2,4}$/u.test(q)&&(!country||country==='KR')&&!q.endsWith('시'))list.push([q+'시','ko']);
  if(native!==lang)list.push([q,lang]);
  return [...new Map(list.map(item=>[item.join('|'),item])).values()].slice(0,4);
}
export async function searchPlaces(query,country,lang,fetcher=fetch,signal=undefined){
  searchURL(query,country,lang); // Validate even if fallback candidates exist.
  const timeout=AbortSignal.timeout(12000),combined=signal?AbortSignal.any([signal,timeout]):timeout;
  for(const [name,language] of searchCandidates(query,country,lang)){
    combined.throwIfAborted();
    const response=await fetcher(searchURL(name,country,language),{signal:combined,headers:{accept:'application/json'}});
    if(!response.ok)throw Error('Location search is temporarily unavailable.');
    const results=normalizeResults(await response.json(),language).filter(p=>!country||!p.countryCode||p.countryCode===country);
    if(results.length)return results;
  }
  return [];
}
export function widgetURL(endpoint,values,{regionCodes=false}={}){
  const base=new URL(endpoint);
  if(base.protocol!=='https:'&&!(base.protocol==='http:'&&['localhost','127.0.0.1'].includes(base.hostname)))throw Error('Use an HTTPS Worker URL.');
  if(base.username||base.password)throw Error('Do not include credentials in the URL.');
  const point=coordinates(values.lat,values.lon),url=new URL('/weather.svg',base.origin);
  const useRegion=regionCodes&&(!values.countryCode||values.countryCode==='KR')&&/^\d{10}$/.test(values.region??'');
  if(useRegion)url.searchParams.set('region',values.region);
  for(const key of ['lat','lon','name','showName','lang','unit','theme','animated','images','style','scene','eclipse','layout','days','hours','dailyStyle','dailyMode','hourStyle','rainDisplay','bannerOutside','summary','titleStyle','titleColor','titleSize','titleAlign','showTitle','markerStyle','markerColor','markerSize','solarEvents','sections','motion','bg','fg','accent']){
    if(useRegion&&(key==='lat'||key==='lon'))continue;
    // Default images=true is implicit, so old Worker versions accept unchanged links.
    if((key==='images'||key==='showName')&&String(values[key])!=='false')continue;
    if(['bg','fg','accent'].includes(key)&&values.theme!=='custom')continue;
    const v=key==='lat'||key==='lon'?String(point[key]):key==='name'?displayName(values.name):String(values[key]??'');
    if(v)url.searchParams.set(key,v);
  }
  return url;
}
