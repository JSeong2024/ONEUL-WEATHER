import {eclipseSprite} from './astronomy.js';
// Source sheets are normalized to a fixed grid before embedding.
import {pixelAssets} from './pixel-assets.generated.js';

export const spriteLayout=Object.freeze({
  sun:[24,24,1,1],moon_phases:[24,24,4,2],stars:[8,8,4,1],
  clouds:[48,24,3,2],fog_layers:[110,24,1,3],dust_particles:[8,8,4,1],
  rain_particles:[8,16,3,1],snow_particles:[8,8,4,1],hail_particles:[8,8,3,1],
  lightning:[32,48,3,1],water_ripple:[24,8,4,1],rain_splash:[16,8,4,1],
  weather_icons:[48,48,4,4]
});
export const eclipseLayout=Object.freeze({
  solar_eclipse_partial:[32,32,4,2],solar_eclipse_special:[32,32,2,2],
  lunar_eclipse_penumbral:[24,24,2,2],lunar_eclipse_partial:[24,24,4,2],lunar_eclipse_total:[24,24,3,1]
});
const allLayout={...spriteLayout,...eclipseLayout};
export const hasEclipseSprites=Object.keys(eclipseLayout).every(key=>typeof pixelAssets[key]==='string');
export const hasSprites=Object.keys(spriteLayout).every(key=>typeof pixelAssets[key]==='string');
const group=(body,attrs='')=>'<g '+attrs+'>'+body+'</g>';
export function sprite(key,index,x,y,width,height,ns='scene'){
  const layout=allLayout[key];
  if(!layout)return '';
  const [w,h,cols,rows]=layout;
  if(typeof pixelAssets[key]!=='string'||!Number.isInteger(index)||index<0||index>=cols*rows)return '';
  return '<svg x="'+x+'" y="'+y+'" width="'+width+'" height="'+height+'" viewBox="'+(index%cols*w)+' '+(Math.floor(index/cols)*h)+' '+w+' '+h+'" overflow="hidden" data-sprite="'+key+':'+index+'"><use href="#px-'+ns+'-'+key+'"/></svg>';
}
export function spriteDefs(body,ns='scene'){
  return Object.entries(allLayout).filter(([key])=>body.includes('href="#px-'+ns+'-'+key+'"')).map(([key,[w,h,c,r]])=>'<image id="px-'+ns+'-'+key+'" width="'+w*c+'" height="'+h*r+'" href="'+pixelAssets[key]+'" style="image-rendering:pixelated"/>').join('');
}
export function pixelIconIndex(code,day=true){
  if(code===0)return day?0:14;
  if(code===1)return day?1:15;
  if(code===2)return day?2:15;
  if(code===3)return 3;
  if([45,48].includes(code))return 12;
  if([51,53,55,56,57].includes(code))return 4;
  if([61,63,66,67].includes(code))return 5;
  if([80,81].includes(code))return 6;
  if([65,82].includes(code))return 7;
  if([71,73,75,77,85,86].includes(code))return 8;
  if(code===95)return 10;
  if([96,99].includes(code))return 11;
  return -1;
}
export function pixelIcon(code,day=true){
  const i=pixelIconIndex(code,day);
  return i<0?'<text x="32" y="40" text-anchor="middle" class="muted" font-size="26">—</text>':sprite('weather_icons',i,2,1,60,60,'icon');
}
export const spriteCss=`
.px-cloud{animation:px-cloud 13s steps(26,end) infinite alternate}
.px-star{animation:px-star 3s steps(3,end) infinite}
.px-rain,.px-hail{animation:px-fall 1s steps(28,end) infinite}
.px-snow{animation:px-snow 4s steps(32,end) infinite}
.px-dust{animation:px-dust 5s steps(25,end) infinite}
.px-fog{animation:px-fog 18s steps(30,end) infinite alternate}
.px-bolt{animation:px-bolt 11s steps(1,end) infinite}
.px-frame{animation:px-frame 2s steps(1,end) infinite}
@keyframes px-cloud{from{transform:translateX(-8px)}to{transform:translateX(12px)}}
@keyframes px-star{50%{opacity:.35}}
@keyframes px-fall{from{transform:translate(0,-80px)}to{transform:translate(var(--px-wind,-12px),80px)}}
@keyframes px-snow{0%{transform:translate(0,-75px)}50%{transform:translate(5px,0)}100%{transform:translate(var(--px-wind,-8px),75px)}}
@keyframes px-dust{from{transform:translate(-55px,4px)}to{transform:translate(55px,-4px)}}
@keyframes px-fog{from{transform:translateX(-10px)}to{transform:translateX(10px)}}
@keyframes px-bolt{0%,89%,92%,100%{opacity:0}90%,91%{opacity:.9}}
@keyframes px-frame{0%{opacity:1}25%,100%{opacity:0}}
@media(prefers-reduced-motion:reduce){.px-cloud,.px-star,.px-rain,.px-snow,.px-hail,.px-dust,.px-fog,.px-bolt,.px-frame{animation:none!important}}
`.trim().replace(/\n/g,'');
function moving(body,name,animated,delay=0,duration=null,opacity=1){
  return group(body,(animated?'class="px-'+name+'" style="animation-delay:'+delay.toFixed(2)+'s;'+(duration?'animation-duration:'+duration.toFixed(2)+'s;':'')+'" ':'')+'opacity="'+opacity+'"');
}
function fourFrames(key,x,y,w,h,animated,duration,offset){
  if(!animated)return sprite(key,0,x,y,w,h);
  return Array.from({length:4},(_,i)=>group(sprite(key,i,x,y,w,h),'class="px-frame" opacity="'+(i===0?1:0)+'" style="animation-duration:'+duration+'s;animation-delay:'+(-((4-i)%4)*duration/4-offset).toFixed(2)+'s"')).join('');
}
export function renderSpriteScene(w,kind,animated,key,phase,scene,astro=null){
  const night=w.day===false,dust=scene==='dust',snow=kind===6,storm=kind===7,wet=[4,5,7].includes(kind),fog=kind===3;
  let body='<image width="220" height="72" href="'+pixelAssets[key]+'" style="image-rendering:pixelated"/>';
  let effects='';
  const event=astro?.event;
  const showEclipse=event&&hasEclipseSprites&&!dust&&(kind===0||kind===1);
  if(showEclipse&&event.kind.startsWith('solar')){
    const dim=event.kind==='solar-total'?.76:event.kind==='solar-annular'?.28:Math.min(.45,event.strength*.45);
    body+='<rect width="220" height="72" fill="#101c35" opacity="'+dim+'"/>';
  }
  if(!dust&&(kind===0||kind===1)){
    if(showEclipse){
      const [sheet,index]=eclipseSprite(event);
      const solar=event.kind.startsWith('solar'),size=solar?28:20;
      effects+=sprite(sheet,index,130-size/2,14-size/2,size,size);
    }else if(night){
      const index=phase===null?null:Math.round(phase*8)%8;
      if(index!==null)effects+=group(index===0?'':sprite('moon_phases',index,120,4,20,20),'data-moon-phase="'+index+'"');
      for(const [i,x,y] of [[0,57,7],[1,81,14],[2,102,3],[0,151,9],[1,178,6]])effects+=moving(sprite('stars',i,x,y,5,5),'star',animated,-x/25,2.6+i*.55,.8);
    }else effects+=sprite('sun',0,120,3,20,20);
    effects+=moving(sprite('clouds',night?5:0,46,9,40,20),'cloud',animated,-4,14,.82);
  }else if(!dust&&!fog&&kind>=0){
    effects+=moving(sprite('clouds',night?5:storm?4:wet?3:2,48,4,56,28),'cloud',animated,-6,16,.65);
  }
  if(fog&&!dust)for(const [i,y] of [[0,33],[1,45]])effects+=moving(sprite('fog_layers',i,-12,y,244,24),'fog',animated,-i*6,18,.55);
  if(dust)for(let i=0;i<20;i++)effects+=moving(sprite('dust_particles',i%4,(i*53+11)%220,(i*31+5)%72,4,4),'dust',animated,-i*.31,4+i%4,.48);
  if(!dust&&(wet||snow)){
    const hail=[96,99].includes(w.code),type=snow?'snow':hail?'hail':'rain';
    const intensity=Math.max(0,snow?w.snowAmount??0:(w.rainAmount??0)+(w.showers??0));
    const count=Math.min(54,(snow?14:20)+Math.round(intensity*10)+(w.code>=80&&w.code<=82?8:0));
    const name=type+'_particles',n=snow?4:3;
    for(let i=0;i<count;i++){
      const x=(i*53+7)%220,y=(i*31+3)%72,duration=snow?3.2+(i%7)*.26:Math.max(.55,1.25-(intensity*.04))+(i%4)*.11;
      effects+=moving(sprite(name,i%n,x,y,snow||hail?6:5,snow||hail?6:10),type,animated,-i*.173,duration,.85);
    }
    if(storm)effects+=moving(sprite('lightning',w.code===99?2:w.code===96?1:0,97,4,32,48),'bolt',animated,-3,11,.72);
    if(wet)for(let i=0;i<4;i++)effects+=fourFrames('rain_splash',30+i*45,60+i%2*3,12,6,animated,1.6,i*.29);
  }
  // Pond locations are artwork-specific. Skip on snow scenes where the shoreline may be frozen.
  if(!snow&&!dust&&!fog){
    const x=key==='clear_night'?160:32;
    effects+=fourFrames('water_ripple',x,55,20,7,animated,3.6,.4);
  }
  const wind=Number.isFinite(w.wind)?Math.min(28,Math.max(3,w.wind*3)):10;
  const direction=Number.isFinite(w.direction)?Math.sin(w.direction*Math.PI/180):.6;
  body+=effects;
  return '<svg x="20" y="60" width="440" height="144" viewBox="0 0 220 72" overflow="hidden" shape-rendering="crispEdges" data-style="pixel" data-background="'+key+'"'+(event?' data-eclipse="'+event.kind+'" data-eclipse-mode="'+(event.preview?'preview':'auto')+'"':'')+(animated?' style="--px-wind:'+(-wind*direction).toFixed(1)+'px"':'')+'><defs><clipPath id="px-scene-clip"><rect width="220" height="72" rx="3"/></clipPath>'+spriteDefs(body)+'</defs><g clip-path="url(#px-scene-clip)">'+body+'</g></svg>';
}
