import * as Astronomy from 'astronomy-engine';

export const eclipseModes=Object.freeze(['auto','off','solar-partial','solar-total','solar-annular','solar-diamond-in','solar-diamond-out','lunar-penumbral','lunar-partial','lunar-total']);
const dayMs=86400000, minuteMs=60000;
const clamp=(n,min=0,max=1)=>Math.max(min,Math.min(max,n));
const between=(now,start,end)=>now>=start&&now<=end;
const ms=t=>t?.date?.getTime();
const localEventMs=e=>ms(e?.time);
const ramp=(t,start,peak,end)=>t<=peak?clamp((t-start)/Math.max(1,peak-start)):clamp((end-t)/Math.max(1,end-peak));

export function eclipseSprite(event){
  if(!event)return null;
  switch(event.kind){
    case 'solar-partial': {
      const f=Math.max(1,Math.min(3,Math.round(clamp(event.strength)*4)));
      return ['solar_eclipse_partial',event.waning?8-f:f];
    }
    case 'solar-total':return ['solar_eclipse_special',0];
    case 'solar-annular':return ['solar_eclipse_special',1];
    case 'solar-diamond-in':return ['solar_eclipse_special',2];
    case 'solar-diamond-out':return ['solar_eclipse_special',3];
    case 'lunar-penumbral':return ['lunar_eclipse_penumbral',Math.round(clamp(event.strength)*3)];
    case 'lunar-partial':return ['lunar_eclipse_partial',Math.min(6,Math.max(1,Math.round(clamp(event.strength)*6)))];
    case 'lunar-total':return ['lunar_eclipse_total',1];
    default:return null;
  }
}
export function previewEclipse(mode){
  if(!eclipseModes.includes(mode)||mode==='auto'||mode==='off')return null;
  return {kind:mode,strength:.7,waning:false,preview:true,visible:true};
}

export const skyStepMs=20*60000;
const skySamples=new Map(), skyEvents=new Map();
const rad=Math.PI/180;
const angleWrap=a=>((a+180)%360+360)%360-180;
function cached(map,key,limit,fn){
  if(map.has(key)){const value=map.get(key);map.delete(key);map.set(key,value);return value;}
  const value=fn();map.set(key,value);while(map.size>limit)map.delete(map.keys().next().value);return value;
}
function horizonPosition(body,date,observer){
  const e=Astronomy.Equator(body,date,observer,true,true);
  const h=Astronomy.Horizon(date,observer,e.ra,e.dec,'normal');
  return {alt:h.altitude,az:h.azimuth};
}
function skySample(observer,t,key){
  return cached(skySamples,key+':'+t,1024,()=>{
    const date=new Date(t);
    const sun=horizonPosition(Astronomy.Body.Sun,date,observer);
    const moon=horizonPosition(Astronomy.Body.Moon,date,observer);
    const delta=(sun.az-moon.az)*rad,sa=sun.alt*rad,ma=moon.alt*rad;
    const east=Math.cos(sa)*Math.sin(delta);
    const up=Math.sin(sa)*Math.cos(ma)-Math.cos(sa)*Math.sin(ma)*Math.cos(delta);
    const tilt=Math.atan2(-up,east)/rad;
    return {t,sun,moon,tilt,phase:Astronomy.MoonPhase(date)/360,illumination:Astronomy.Illumination(Astronomy.Body.Moon,date).phase_fraction};
  });
}
function dayEvents(observer,t,key){
  return cached(skyEvents,key+':'+t,96,()=>{
    const result=[];
    for(const [name,body] of [['sun',Astronomy.Body.Sun],['moon',Astronomy.Body.Moon]]){
      for(const direction of [1,-1]){
        const time=Astronomy.SearchRiseSet(body,observer,direction,new Date(t),1);
        if(time&&time.date.getTime()<t+dayMs)result.push({body:name,direction,t:time.date.getTime()});
      }
    }
    return result;
  });
}
function interpolateSample(a,b,t){
  if(a.t===b.t)return {...a,t};
  const p=clamp((t-a.t)/(b.t-a.t)),mix=(x,y)=>x+(y-x)*p;
  const angle=(x,y)=>x+angleWrap(y-x)*p;
  const pos=(x,y)=>({alt:mix(x.alt,y.alt),az:(angle(x.az,y.az)+360)%360});
  return {t,sun:pos(a.sun,b.sun),moon:pos(a.moon,b.moon),tilt:angle(a.tilt,b.tilt),phase:((a.phase+angleWrap((b.phase-a.phase)*360)*p/360)%1+1)%1,illumination:mix(a.illumination,b.illumination)};
}
// Fixed UTC 00/20/40 grid, six hours of future animation, bounded isolate-local LRU.
// Exact rise/set times are inserted as extra samples, never rounded to the grid.
export function getSkyTrack(options,date=new Date()){
  if(!Astronomy||!Number.isFinite(options.lat)||!Number.isFinite(options.lon)||!Number.isFinite(date.getTime()))return null;
  try{
    const now=date.getTime(),start=Math.floor(now/skyStepMs)*skyStepMs,end=start+18*skyStepMs;
    const observer=new Astronomy.Observer(options.lat,options.lon,0),key=options.lat+','+options.lon;
    const grid=Array.from({length:19},(_,i)=>skySample(observer,start+i*skyStepMs,key));
    const day=Math.floor(start/dayMs)*dayMs;
    const events=[...dayEvents(observer,day,key),...(end>=day+dayMs?dayEvents(observer,day+dayMs,key):[])].sort((a,b)=>a.t-b.t);
    const relevant=events.filter(e=>e.t>=start&&e.t<=end);
    const times=[now,...grid.filter(p=>p.t>now).map(p=>p.t),...relevant.filter(e=>e.t>now).map(e=>e.t)];
    const samples=[...new Set(times)].sort((a,b)=>a-b).map(t=>{
      const exact=relevant.find(e=>e.t===t);
      const i=Math.min(17,Math.floor((t-start)/skyStepMs));
      const sample=exact?skySample(observer,t,key):interpolateSample(grid[i],grid[i+1],t);
      const visibility=name=>{
        const matching=events.filter(e=>e.body===name);
        const previous=matching.filter(e=>e.t<=t).at(-1),next=matching.find(e=>e.t>t);
        if(matching.some(e=>e.t===t))return 0;
        const above=previous?previous.direction===1:next?next.direction===-1:sample[name].alt>-.3;
        return above?clamp((sample[name].alt+.9)/2,.05,1):0;
      };
      return {...sample,sunVisibility:visibility('sun'),moonVisibility:visibility('moon')};
    });
    return {stepMinutes:20,samples,events:relevant,endsAt:end};
  }catch{return null;}
}

function altitude(body,date,observer){
  const e=Astronomy.Equator(body,date,observer,true,true);
  return Astronomy.Horizon(date,observer,e.ra,e.dec,'normal').altitude;
}
function solarEvent(date,observer,now){
  // A nearby global event is a cheap guard against searching years of local events.
  const global=Astronomy.SearchGlobalSolarEclipse(new Date(now-dayMs));
  if(Math.abs(ms(global.peak)-now)>dayMs)return null;
  const e=Astronomy.SearchLocalSolarEclipse(new Date(now-dayMs),observer);
  const start=localEventMs(e.partial_begin),end=localEventMs(e.partial_end),peak=localEventMs(e.peak);
  if(!between(now,start,end)||altitude(Astronomy.Body.Sun,date,observer)<=0)return null;
  const central=e.total_begin&&e.total_end&&between(now,localEventMs(e.total_begin),localEventMs(e.total_end));
  const kind=central&&e.kind==='total'?'solar-total':central&&e.kind==='annular'?'solar-annular':'solar-partial';
  return {kind,strength:clamp(ramp(now,start,peak,end)*e.obscuration),waning:now>peak,visible:true,preview:false};
}
function lunarEvent(date,observer,now){
  const e=Astronomy.SearchLunarEclipse(new Date(now-dayMs));
  const peak=ms(e.peak),delta=Math.abs(now-peak)/minuteMs;
  if(delta>e.sd_penum||altitude(Astronomy.Body.Moon,date,observer)<=0)return null;
  let kind='lunar-penumbral',strength=1-delta/Math.max(1,e.sd_penum);
  if(e.sd_total>0&&delta<=e.sd_total){kind='lunar-total';strength=1;}
  else if(e.sd_partial>0&&delta<=e.sd_partial){
    kind='lunar-partial';strength=clamp((e.sd_partial-delta)/Math.max(1,e.sd_partial-e.sd_total)*(e.obscuration||1));
  }
  return {kind,strength,waning:now>peak,visible:true,preview:false};
}
// All calculations use the render instant, never the stale meteorological model timestamp.
// Phase and eclipse are independent of cloud cover; the renderer handles visual obstruction.
export function getAstronomy(options,date=new Date(),withTrack=false){
  const now=date.getTime();
  if(!Number.isFinite(now))return {phase:null,illumination:null,event:null};
  const track=withTrack?getSkyTrack(options,date):null;
  let phase=null, illumination=null;
  try{
    phase=track?.samples[0]?.phase??Astronomy.MoonPhase(date)/360;
    illumination=track?.samples[0]?.illumination??Astronomy.Illumination(Astronomy.Body.Moon,date).phase_fraction;
    const mode=options.eclipse??'auto';
    if(mode!=='auto')return {phase,illumination,...(track?{track}:{}),event:previewEclipse(mode)};
    if(!Number.isFinite(options.lat)||!Number.isFinite(options.lon))return {phase,illumination,...(track?{track}:{}),event:null};
    const observer=new Astronomy.Observer(options.lat,options.lon,0);
    let event=null;
    // Eclipses only happen close to new or full Moon.
    if(phase<.055||phase>.945||Math.abs(phase-.5)<.055){
      const exactPhase=Astronomy.MoonPhase(date)/360;
      if(exactPhase<.05||exactPhase>.95)event=solarEvent(date,observer,now);
      else if(Math.abs(exactPhase-.5)<.05)event=lunarEvent(date,observer,now);
    }
    return {phase,illumination,event,...(track?{track}:{})};
  }catch{
    // Astronomy failure must never discard valid weather data.
    return {phase,illumination,...(track?{track}:{}),event:null};
  }
}
