import manifest from './city-layers-manifest.generated.js';
export const cityLayerFiles = Object.freeze({...manifest.assets});
export function citySeason(latitude, localDate) {
  const month = localDate instanceof Date ? localDate.getUTCMonth()+1 : NaN;
  if (!Number.isFinite(latitude)||Math.abs(latitude)>90||Math.abs(latitude)<manifest.seasonPolicy.equatorialLatitude) return 'summer';
  return (latitude<0?manifest.seasonPolicy.southWinterMonths:manifest.seasonPolicy.northWinterMonths).includes(month)?'winter':'summer';
}
// localDate must be a civil-time Date (UTC fields), not a raw UTC instant.
export function cityLayerTime(weather, localDate, event) {
  const base=weather.day===false?'night':'day';
  if(event?.preview||event?.visible||!(localDate instanceof Date)||!Number.isFinite(localDate.getTime())) return base;
  const stamp=localDate.toISOString().slice(0,10);
  const entry=weather.days?.find(d=>d.date===stamp);
  const same=weather.currentEpoch==null||weather.time?.slice(0,10)===stamp;
  const clock=s=>/^([01]\d|2[0-3]):[0-5]\d$/.test(s)?Number(s.slice(0,2))*60+Number(s.slice(3)):NaN;
  const rise=clock(entry?.sunrise??(same?weather.sunrise:null)), set=clock(entry?.sunset??(same?weather.sunset:null));
  const m=localDate.getUTCHours()*60+localDate.getUTCMinutes();
  if(m>=rise-30&&m<rise)return 'dawn';
  if(m>=set&&m<set+30)return 'dusk';
  return base;
}
export function cityLayerWeather(kind,scene,weather={}){
  if(scene==='dust')return 'dust';
  // WMO 1 = mainly clear, 2 = partly cloudy (KMA SKY 3), 3 = overcast.
  // The existing UI condition() collapses 1/2; preserve raw code for scenery only.
  if(kind===1&&weather.code===2)return 'mostly-cloudy';
  if(kind===2&&weather.code===3)return 'overcast';
  return ['clear','partly-cloudy','mostly-cloudy','fog','rain','rain','snow','rain'][kind]??'overcast';
}
export function selectCityLayers({weather={},kind,scene,latitude,localDate,event,available=key=>Object.hasOwn(cityLayerFiles,key)}={}){
  const season=citySeason(latitude,localDate), time=cityLayerTime(weather,localDate,event), condition=cityLayerWeather(kind,scene,weather);
  const base=weather.day===false?'night':'day';
  const legacyCondition=condition==='mostly-cloudy'?'overcast':condition;
  const legacy=[...(condition==='fog'||condition==='dust'?[condition]:[]),...(condition==='clear'&&['dawn','dusk'].includes(time)?['clear-'+time]:[]),...(condition==='partly-cloudy'&&base==='day'?['partly-cloudy-day']:[]),...(['clear','rain','snow','overcast'].includes(legacyCondition)?[legacyCondition+'-'+base]:[]),'overcast-'+base,'clear-'+base];
  const result={season,time,condition,legacy:[...new Set(legacy)],cloudCount:event?.visible||event?.preview?0:manifest.cloudCounts[condition]??0,sky:null,landscape:null,mode:'legacy'};
  if(['fog','dust'].includes(condition))return result;
  const pick=keys=>keys.find(k=>Object.hasOwn(cityLayerFiles,k)&&available(k))??null;
  const times=[...new Set([time,base])];
  const skyConditions=condition==='snow'?['snow','overcast']:condition==='partly-cloudy'?['partly-cloudy','clear']:condition==='mostly-cloudy'?['mostly-cloudy','overcast']: [condition,'overcast','clear'];
  const sky=pick(skyConditions.flatMap(c=>times.flatMap(t=>[`${season}_${c}_${t}_sky`,`${c}_${t}_sky`,`${season==='winter'?'summer':'winter'}_${c}_${t}_sky`])));
  const landConditions=condition==='partly-cloudy'?['partly-cloudy','clear','overcast']:condition==='mostly-cloudy'?['overcast','clear']:condition==='snow'?['snow']:condition==='clear'?['clear','overcast']: [condition,'overcast'];
  // Snow scenery is shared across hemispheres when snow actually falls.
  const landSeason=condition==='snow'?'winter':season;
  const landscape=pick(landConditions.flatMap(c=>times.map(t=>`${landSeason}_${c}_${t}_landscape`)));
  if(!sky||!landscape)return result;
  return {...result,mode:'layered',sky,landscape,cloudCount:event?.visible||event?.preview?0:manifest.cloudCounts[condition]??0};
}
