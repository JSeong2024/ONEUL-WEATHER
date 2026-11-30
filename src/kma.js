// Server-only KMA adapter for the public data portal. Never expose credentials to clients.
import {summarizeHalf} from './weather.js';
const endpoint='https://apis.data.go.kr/1360000/VilageFcstInfoService_2.0/';
const KST=9*3600000;
const hour=3600000;
const villageInterval=3*hour;
const dailyExtremes=[['high','TMX'],['low','TMN']];
const numeric=value=>{
  if(value===null||value===undefined||String(value).trim()==='')return null;
  const n=Number(value);return Number.isFinite(n)&&n>-900&&n<900?n:null;
};
const range=(v,min,max)=>{const n=numeric(v);return n!==null&&n>=min&&n<=max?n:null;};
const iso=ms=>new Date(ms+KST).toISOString().slice(0,16);
export function gridCoordinates(lat,lon){
  const rad=Math.PI/180, re=6371.00877/5, s1=30*rad,s2=60*rad;
  const sn=Math.log(Math.cos(s1)/Math.cos(s2))/Math.log(Math.tan(Math.PI/4+s2/2)/Math.tan(Math.PI/4+s1/2));
  const sf=Math.pow(Math.tan(Math.PI/4+s1/2),sn)*Math.cos(s1)/sn;
  const ro=re*sf/Math.pow(Math.tan(Math.PI/4+38*rad/2),sn);
  const ra=re*sf/Math.pow(Math.tan(Math.PI/4+lat*rad/2),sn);
  const theta=(lon-126)*rad*sn;
  return {nx:Math.floor(ra*Math.sin(theta)+43.5),ny:Math.floor(ro-ra*Math.cos(theta)+136.5)};
}
export function baseSlot(kind,now=new Date()){
  // Subtract the documented delivery delay before choosing the most recent issue.
  const offset=kind==='ultra'?45:10;
  const adjusted=now.getTime()+KST-offset*60000;
  const date=new Date(adjusted);
  let base=Math.floor(adjusted/hour)*hour;
  if(kind==='village')base-=((date.getUTCHours()+1)%3)*hour;
  if(kind==='ultra')base+=30*60000;
  const stamp=new Date(base).toISOString();
  return {base_date:stamp.slice(0,10).replaceAll('-',''),base_time:stamp.slice(11,16).replace(':','')};
}
function itemTime(date,time){
  if(!/^\d{8}$/.test(String(date))||!/^\d{4}$/.test(String(time)))return null;
  const d=String(date),t=String(time),s=d.slice(0,4)+'-'+d.slice(4,6)+'-'+d.slice(6,8)+'T'+t.slice(0,2)+':'+t.slice(2);
  const ms=Date.parse(s+'Z');return Number.isFinite(ms)&&new Date(ms).toISOString().slice(0,16)===s?s:null;
}
export function kmaWeatherCode(pty,sky,lightning=0){
  if(numeric(lightning)>0)return 95;
  switch(numeric(pty)){case 1:case 4:return 61;case 2:case 6:return 67;case 3:case 7:return 73;case 5:return 51;}
  if(numeric(pty)!==0)return null;
  return ({1:0,3:2,4:3})[numeric(sky)]??null;
}
const inFlight=new WeakMap();
const operations={observation:'getUltraSrtNcst',ultra:'getUltraSrtFcst',village:'getVilageFcst'};
function load(kind,grid,key,fetcher,slot,cache,origin){
  let pending=inFlight.get(fetcher);
  if(!pending){pending=new Map();inFlight.set(fetcher,pending);}
  const id=[origin,kind,grid.nx,grid.ny,slot.base_date,slot.base_time].join('|');
  if(pending.has(id))return pending.get(id);
  const task=loadIssue(kind,grid,key,fetcher,slot,cache,origin).finally(()=>{if(pending.get(id)===task)pending.delete(id);});
  pending.set(id,task);return task;
}
async function loadIssue(kind,grid,key,fetcher,slot,cache,origin){
  // Separate cache key contains only the issue and grid, never the service key.
  const cacheKey=origin?new Request(new URL('/__cache/kma-v1/'+kind+'?'+new URLSearchParams({...grid,...slot}),origin)):null;
  if(cacheKey&&cache)try{const hit=await cache.match(cacheKey);if(hit){const rows=await hit.json();if(Array.isArray(rows)&&rows.length)return rows;}}catch{}
  try{
    const url=new URL(operations[kind],endpoint);
    url.search=new URLSearchParams({serviceKey:key,pageNo:'1',numOfRows:'2000',dataType:'JSON',...slot,...grid}).toString();
    const response=await fetcher(url,{signal:AbortSignal.timeout(7000),headers:{accept:'application/json'}});
    if(!response.ok)throw Error('KMA request failed');
    const body=(await response.json())?.response;
    const rows=body?.body?.items?.item;
    if(!['0','00'].includes(String(body?.header?.resultCode))||!Array.isArray(rows)||!rows.length||Number(body.body.totalCount)>rows.length)throw Error('KMA data unavailable');
    const valid=rows.filter(r=>String(r.baseDate)===slot.base_date&&String(r.baseTime).padStart(4,'0')===slot.base_time&&Number(r.nx)===grid.nx&&Number(r.ny)===grid.ny);
    if(valid.length!==rows.length)throw Error('KMA response mismatch');
    if(cacheKey&&cache)try{await cache.put(cacheKey,new Response(JSON.stringify(valid),{headers:{'content-type':'application/json','cache-control':'public, max-age='+(kind==='village'?10800:600)}}));}catch{}
    return valid;
  }catch{return [];} // Do not propagate URLs, provider bodies or credential-bearing errors.
}
function grouped(rows){
  const result=new Map();
  for(const r of rows){
    const t=itemTime(r.fcstDate,String(r.fcstTime).padStart(4,'0'));if(!t)continue;
    if(!result.has(t))result.set(t,Object.create(null));
    result.get(t)[r.category]=r.fcstValue;
  }
  return result;
}
function applyDailyExtremes(day,slots,slot){
  const issuedAt=itemTime(slot.base_date,slot.base_time);
  for(const [field,category] of dailyExtremes){
    const sourceField=field+'Source';
    if(day[sourceField]?.provider==='kma')continue;
    const value=slots.map(([,forecast])=>range(forecast[category],-80,65)).find(n=>n!==null);
    if(value===undefined)continue;
    day[field]=value;
    day[sourceField]={provider:'kma',issuedAt};
  }
}
const dailySlots=(forecast,date)=>[...forecast].filter(([time])=>time.startsWith(date+'T'));
const missingExtremes=day=>dailyExtremes.some(([field])=>day[field+'Source']?.provider!=='kma');

function apparentTemperature(temperature,humidity,wind){
  if(humidity===null||wind===null)return null;
  // Steadman's shaded apparent temperature. Humidity is percent and wind is m/s.
  const vapourPressure=humidity/100*6.105*Math.exp(17.27*temperature/(237.7+temperature));
  return temperature+0.33*vapourPressure-0.7*wind-4;
}

export async function enrichKma(options,weather,{serviceKey='',fetcher=fetch,now=new Date(),cache=null,origin=null}={}){
  // Asia/Seoul is a routing hint, not a jurisdictional boundary. Offshore/missing data falls back.
  if(!serviceKey||weather.timezone!=='Asia/Seoul'||options.lat<32.5||options.lat>39||options.lon<124||options.lon>132)return weather;
  const grid=options.kmaGrid??gridCoordinates(options.lat,options.lon);
  const villageSlot=baseSlot('village',now);
  const request=(kind,slot=baseSlot(kind,now))=>load(kind,grid,serviceKey,fetcher,slot,cache,origin);
  const [obs,ultra,village]=await Promise.all([request('observation'),request('ultra'),request('village',villageSlot)]);
  const observation=Object.fromEntries(obs.map(r=>[r.category,r.obsrValue]));
  const short=grouped(village),near=grouped(ultra);
  const out={...weather,days:weather.days.map(d=>({...d})),hours:weather.hours.map(h=>({...h}))};
  let used=false;
  const temperature=range(observation.T1H,-80,65);
  const observedAt=obs.length?itemTime(obs[0].baseDate,String(obs[0].baseTime).padStart(4,'0')):null;
  if(temperature!==null&&observedAt&&observedAt.slice(0,10)===weather.time.slice(0,10)){
    out.temperature=temperature;out.time=observedAt;out.currentEpoch=Date.parse(observedAt+'+09:00')/1000;out.utcOffsetSeconds=32400;out.currentSource='kma';used=true;
    out.apparent=apparentTemperature(temperature,range(observation.REH,0,100),range(observation.WSD,0,150));
    out.apparentSource=out.apparent===null?null:{provider:'kma',observedAt,derived:true};
    for(const [field,category,min,max] of [['humidity','REH',0,100],['wind','WSD',0,150],['direction','VEC',0,360],['rainAmount','RN1',0,500]]){
      const n=range(observation[category],min,max);if(n!==null)out[field]=n;
    }
    const pty=numeric(observation.PTY);
    if(pty===0){out.rainAmount=0;out.showers=0;out.snowAmount=0;
      const future=[...near.keys()].sort().find(t=>t>=iso(now.getTime())&&Date.parse(t+'+09:00')-now.getTime()<=hour);
      const sky=future?near.get(future).SKY:null;
      if([0,1,2,3].includes(out.code)||out.code>=51)out.code=kmaWeatherCode(0,sky)??out.code;
    }else{
      const code=kmaWeatherCode(pty,null);if(code!==null){out.code=code;out.showers=0;if([1,4,5].includes(pty))out.snowAmount=0;if([3,7].includes(pty))out.rainAmount=0;}
    }
  }
  const mergeHour=h=>{
    const s=short.get(h.time),n=near.get(h.time);
    if(!s&&!n)return;
    const v=range(n?.T1H,-80,65)??range(s?.TMP,-80,65);
    const code=kmaWeatherCode(n?.PTY??s?.PTY,n?.SKY??s?.SKY,n?.LGT);
    const rain=range(n?.POP,0,100)??range(s?.POP,0,100);
    if(v!==null){h.temperature=v;used=true;}
    if(code!==null){h.code=code;used=true;}
    if(rain!==null){h.rain=rain;used=true;}
  };
  for(const h of out.hours)mergeHour(h);
  if(Array.isArray(weather.forecastHours)&&weather.forecastHours.length){
    out.forecastHours=weather.forecastHours.map(h=>({...h}));
    for(const h of out.forecastHours)mergeHour(h);
    for(const d of out.days){
      for(const period of ['am','pm']){
        const half=summarizeHalf(out.forecastHours,d.date,period);
        if(half.code!==null||half.rain!==null)d[period]=half;
      }
    }
  }
  for(const d of out.days){
    const slots=dailySlots(short,d.date);
    applyDailyExtremes(d,slots,villageSlot);
    if(dailyExtremes.some(([field])=>d[field+'Source']?.provider==='kma'))used=true;
    // Only replace the daily maximum chance when all 24 hourly values are present.
    const probabilities=slots.map(([,s])=>range(s.POP,0,100));
    if(slots.length===24&&probabilities.every(v=>v!==null)){d.rain=Math.max(...probabilities);used=true;}
  }
  const today=out.days.find(d=>d.date===iso(now.getTime()).slice(0,10));
  if(today&&missingExtremes(today)&&(obs.length||ultra.length||village.length)){
    // Recover today's values from up to 24 hours of earlier issues, newest first.
    // Fetch small batches to bound latency while avoiding unnecessary older issues.
    for(let batch=0;batch<2&&missingExtremes(today);batch++){
      const slots=Array.from({length:4},(_,i)=>baseSlot('village',new Date(now.getTime()-(batch*4+i+1)*villageInterval)));
      const issues=await Promise.all(slots.map(slot=>request('village',slot)));
      for(const [i,rows] of issues.entries())applyDailyExtremes(today,dailySlots(grouped(rows),today.date),slots[i]);
    }
    if(dailyExtremes.some(([field])=>today[field+'Source']?.provider==='kma'))used=true;
  }
  if(used)out.kmaUsed=true;
  return out;
}
