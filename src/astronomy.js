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
export function getAstronomy(options,date=new Date()){
  const now=date.getTime();
  if(!Number.isFinite(now))return {phase:null,illumination:null,event:null};
  let phase=null, illumination=null;
  try{
    phase=Astronomy.MoonPhase(date)/360;
    illumination=Astronomy.Illumination(Astronomy.Body.Moon,date).phase_fraction;
    const mode=options.eclipse??'auto';
    if(mode!=='auto')return {phase,illumination,event:previewEclipse(mode)};
    if(!Number.isFinite(options.lat)||!Number.isFinite(options.lon))return {phase,illumination,event:null};
    const observer=new Astronomy.Observer(options.lat,options.lon,0);
    let event=null;
    // Eclipses only happen close to new or full Moon.
    if(phase<.05||phase>.95)event=solarEvent(date,observer,now);
    else if(Math.abs(phase-.5)<.05)event=lunarEvent(date,observer,now);
    return {phase,illumination,event};
  }catch{
    // Astronomy failure must never discard valid weather data.
    return {phase,illumination,event:null};
  }
}
