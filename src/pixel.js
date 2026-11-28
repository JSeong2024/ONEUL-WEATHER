import {hasSprites,renderSpriteScene,spriteCss} from './sprites.js';
// Embedded PNG background and independent, clipped SVG weather effects.
import {pixelAssets} from './pixel-assets.generated.js';
const rect=(x,y,w,h,fill)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+fill+'"/>';
const group=(body,attrs='')=>'<g '+attrs+'>'+body+'</g>';
const cycle=29.530588*86400000;
const epoch=Date.parse('2000-01-06T18:14:00Z');

// Mean synodic cycle; an approximate phase, not a lunar ephemeris.
// Reference: https://eclipse.gsfc.nasa.gov/phase/phasecat.html
export function moonPhase(localTime,utcOffsetSeconds=0) {
  if(typeof localTime!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(localTime)||!Number.isFinite(utcOffsetSeconds))return null;
  const ms=Date.parse(localTime+'Z')-utcOffsetSeconds*1000;
  if(!Number.isFinite(ms))return null;
  return ((ms-epoch)%cycle+cycle)%cycle/cycle;
}
function moon(phase){
  if(phase===null)return '';
  const theta=phase*2*Math.PI, waxing=phase<.5, lit=(1-Math.cos(theta))/2;
  let dark='',light='';
  for(let y=-5;y<=5;y++){
    const r=Math.floor(Math.sqrt(30-y*y)), width=r*2+1;
    const count=Math.round(width*lit);
    dark+=rect(91-r,10+y,width,1,'#38415e');
    if(count>0)light+=rect(waxing?92+r-count:91-r,10+y,count,1,'#f6e3a6');
  }
  return group(dark+light,'data-moon-phase="'+Math.round(phase*8)%8+'"');
}
const fallbackCss='.px-cloud{animation:px-drift 8s steps(8,end) infinite alternate}.px-star{animation:px-twinkle 3s steps(2,end) infinite}.px-rain{animation:px-rain 1s steps(12,end) infinite}.px-snow{animation:px-snow 4s steps(18,end) infinite}.px-hail{animation:px-rain .85s steps(12,end) infinite}.px-fog{animation:px-drift 7s steps(7,end) infinite alternate}.px-water{animation:px-water 2s steps(3,end) infinite alternate}.px-bolt{animation:px-bolt 9s steps(1,end) infinite}@keyframes px-drift{from{transform:translateX(-2px)}to{transform:translateX(6px)}}@keyframes px-twinkle{50%{opacity:.4}}@keyframes px-rain{from{transform:translate(0,-36px)}to{transform:translate(-9px,36px)}}@keyframes px-snow{0%{transform:translate(0,-36px)}50%{transform:translate(3px,0)}100%{transform:translate(-2px,36px)}}@keyframes px-water{to{transform:translateX(3px)}}@keyframes px-bolt{0%,90%,94%,100%{opacity:0}91%,93%{opacity:.9}}@media(prefers-reduced-motion:reduce){.px-cloud,.px-star,.px-rain,.px-snow,.px-hail,.px-fog,.px-water,.px-bolt{animation:none!important}}';

export const pixelCss=hasSprites?spriteCss:fallbackCss;
export function selectBackground(w,kind,scene='auto'){
  const condition=scene==='dust'?'dust':kind===6?'snowy':kind===3?'foggy':[4,5,7].includes(kind)?'rainy':kind===0?'clear':'cloudy';
  return condition+'_'+(w.day===false?'night':'day');
}
export function renderPixelScene(w,kind,animated,scene='auto',astro=null){
  const key=selectBackground(w,kind,scene);
  if(hasSprites)return renderSpriteScene(w,kind,animated,key,astro?.phase??moonPhase(w.time,w.utcOffsetSeconds),scene,astro);
  const snow=kind===6, storm=kind===7, wet=kind===4||kind===5||storm, fog=kind===3;
  const night=w.day===false;
  const dust=scene==='dust';
  const background='<image width="110" height="36" href="'+pixelAssets[key]+'" preserveAspectRatio="none" style="image-rendering:pixelated"/>';
  let sky='';
  const phase=moonPhase(w.time,w.utcOffsetSeconds);
  if(!dust&&night&&(kind===0||kind===1)){
    sky+=group(moon(phase),'transform="translate(-29 -3)"');
    for(const [x,y] of [[29,4],[40,6],[48,2],[72,3],[78,8],[93,4]])sky+=group(rect(x,y,0.5,0.5,'#e7e2bc'),animated?'class="px-star" style="animation-delay:-'+(x%7)/2+'s"':'');
  }else if(!dust&&!night&&(kind===0||kind===1)){
    sky+=rect(59,3,5,7,'#ffdf83')+rect(58,4,7,5,'#ffdf83')+rect(59,4,2,2,'#fff0b3');
  }
  let effects='';
  if(!dust&&fog){for(const [x,y,width] of [[8,17,39],[40,22,46],[0,27,63]])effects+=group(rect(x,y,width,1,'#e0e7ec')+rect(x+12,y+2,width-10,1,'#e0e7ec'),(animated?'class="px-fog" ':'')+'opacity=".15"');}
  if(!dust&&(wet||snow)){
    const hail=w.code===96||w.code===99;
    const intensity=Math.max(0,snow?w.snowAmount??0:(w.rainAmount??0)+(w.showers??0));
    const count=Math.min(54,Math.max(snow?18:24,(snow?18:24)+Math.round(intensity*12)+(w.code>=80&&w.code<=82?8:0)));
    for(let i=0;i<count;i++){
      const x=(i*37+7)%110,y=(i*19+3)%36;
      const type=snow?'snow':hail?'hail':'rain';
      const mark=snow?rect(x,y,1+(i%5===0?1:0),1,'#f5faff'):hail?rect(x,y,2,2,'#d4ecf5'):rect(x,y,1,3,'#b5d7ef')+rect(x-1,y+3,1,1,'#b5d7ef');
      effects+=group(mark,animated?'class="px-'+type+'" style="animation-delay:-'+((i*0.173)%4).toFixed(2)+'s"':'');
    }
    if(storm)effects+=group('<path d="M58 3h7l-4 8h5L55 23l4-10h-6z" fill="#fff0aa"/>',animated?'class="px-bolt"':'opacity=".65"');
  }
  return '<svg x="20" y="60" width="440" height="144" viewBox="0 0 110 36" overflow="hidden" shape-rendering="crispEdges" data-style="pixel" data-background="'+key+'">'+background+sky+effects+'</svg>';
}
