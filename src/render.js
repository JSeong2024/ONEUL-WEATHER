import {getAstronomy} from './astronomy.js';
import {hasSprites,pixelIcon,spriteDefs} from './sprites.js';
import {pixelCss,renderPixelScene} from './pixel.js';
import {renderCityScene,citySceneConditions,localWeatherTime} from './city.js';
import {cityAssets} from './pixel-assets.generated.js';
export const escapeXml = value => String(value).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
const labels = {
  en:{feels:'Feels like',humidity:'Humidity',rain:'Rain chance (daily max)',today:'Today’s low / high',low:'Low',high:'High',shortRain:'Rain',tomorrow:'Tomorrow',updated:'Model time',unknown:'Unavailable',error:'Weather data unavailable',conditions:['Clear','Partly cloudy','Cloudy','Fog','Drizzle','Rain','Snow','Thunderstorm']},
  ko:{feels:'체감온도',humidity:'습도',rain:'강수확률 (일 최대)',today:'오늘 최저 / 최고',low:'최저',high:'최고',shortRain:'강수',tomorrow:'내일',updated:'기상 데이터 시각',unknown:'정보 없음',error:'날씨 정보를 불러올 수 없습니다.',conditions:['맑음','구름 조금','흐림','안개','이슬비','비','눈','뇌우']},
  ja:{feels:'体感温度',humidity:'湿度',rain:'降水確率（日最大）',today:'今日の最低 / 最高',low:'最低',high:'最高',shortRain:'降水',tomorrow:'明日',updated:'データ時刻',unknown:'不明',error:'気象情報を取得できません。',conditions:['晴れ','晴れ時々曇り','曇り','霧','霧雨','雨','雪','雷雨']}
};
export function condition(code) {
  if (code===0) return 0;
  if ([1,2].includes(code)) return 1;
  if (code===3) return 2;
  if ([45,48].includes(code)) return 3;
  if ([51,53,55,56,57].includes(code)) return 4;
  if ([61,63,65,66,67,80,81,82].includes(code)) return 5;
  if ([71,73,75,77,85,86].includes(code)) return 6;
  if ([95,96,99].includes(code)) return 7;
  return -1;
}
function icon(code, day=true, motion=false, intensity=0) {
  const k=condition(code);
  const sun='<circle cx="32" cy="30" r="13" fill="#F5B942"/><path d="M32 8v6m0 32v6M10 30h6m32 0h6M16 14l5 5m22 22 5 5m0-32-5 5M21 41l-5 5" stroke="#F5B942" stroke-width="3" stroke-linecap="round"/>';
  const moon='<path d="M39 10a22 22 0 1 0 15 32A22 22 0 0 1 39 10Z" fill="#E9C56E"/>';
  const cloud='<path d="M17 44a10 10 0 0 1 1-20 15 15 0 0 1 28 3 9 9 0 1 1 3 17Z" fill="#A9BDD4" stroke="#7792B0"/>';
  if(motion && k>=0){
    if(k===0)return day?'<g class="sun-spin">'+sun+'</g>':moon+'<circle class="star" cx="50" cy="14" r="2" fill="#E9C56E"/><circle class="star" cx="15" cy="9" r="1.6" fill="#E9C56E"/>';
    if(k===1)return '<g transform="translate(-5 -6) scale(.8)">'+(day?sun:moon)+'</g><g transform="translate(6 7)"><g class="cloud-drift">'+cloud+'</g></g>';
    if(k===2)return '<g class="cloud-drift">'+cloud+'</g>';
    if(k===3)return cloud+'<g class="fog-drift" stroke="#92A6BA" stroke-width="3" stroke-linecap="round"><path d="M12 49h40M18 55h30"/></g>';
    const snow=k===6, hail=code===96||code===99, storm=k===7;
    const count=Math.max(3,Math.min(7,3+Math.ceil(Math.max(0,intensity)*2)));
    const particles=Array.from({length:count},(_,i)=>{
      const x=15+i*32/(count-1), delay=-(i*0.23).toFixed(2), duration=snow?2.4+i*.11:code>=80&&code<=82?.65:1.05;
      const mark=snow?'<circle r="2.3" fill="#8EBBDF"/>':hail?'<circle r="2.7" fill="#B9DDF0" stroke="#729BB9"/>':'<path d="M0 0l-3 7" stroke="#65A9E8" stroke-width="2.5" stroke-linecap="round"/>';
      return '<g transform="translate('+x+' 44)"><g class="'+(snow?'snow-fall':'rain-fall')+'" style="animation-delay:'+delay+'s;animation-duration:'+duration+'s">'+mark+'</g></g>';
    }).join('');
    return '<g class="cloud-drift">'+cloud+'</g><g clip-path="url(#precip-clip)">'+particles+'</g>'+(storm?'<path class="bolt" d="M34 42l-9 10h8l-4 10 15-15h-9l4-5Z" fill="#F5B942"/>':'');
  }
  if(k===0) return day?sun:moon;
  if(k===1) return '<g transform="translate(-5 -6) scale(.8)">'+(day?sun:moon)+'</g><g transform="translate(6 7)">'+cloud+'</g>';
  if(k===2) return cloud;
  if(k===3) return cloud+'<path d="M12 49h40M18 55h30" stroke="#92A6BA" stroke-width="3" stroke-linecap="round"/>';
  if(k===4||k===5) return cloud+'<path d="M20 49l-3 7m16-7-3 7m16-7-3 7" stroke="#65A9E8" stroke-width="3" stroke-linecap="round"/>';
  if(k===6) return cloud+'<g fill="#9BC6E8"><circle cx="20" cy="53" r="3"/><circle cx="33" cy="57" r="3"/><circle cx="46" cy="53" r="3"/></g>';
  if(k===7) return cloud+'<path d="M34 42l-9 10h8l-4 10 15-15h-9l4-5Z" fill="#F5B942"/>';
  return '<text x="32" y="40" text-anchor="middle" class="muted" font-size="26">—</text>';
}
// The compact forecast uses the same PNG artwork as the configurator.
function weatherArtKey(code,day=true){
  if(code===0)return day?'sunny':'night';
  if(code===1)return day?'partly':'partly-night';
  if(code===2)return day?'mostly':'mostly-night';
  if(code===3)return 'cloudy';
  if([45,48].includes(code))return day?'fog':'fog-night';
  if([71,73,75,77,85,86].includes(code))return 'snow';
  if([80,81,82].includes(code))return day?'showers':'showers-night';
  if([95,96,99].includes(code))return 'thunder';
  if([56,57,66,67].includes(code))return 'sleet';
  if([51,53,55,61,63,65].includes(code))return 'rain';
  return null;
}
function artworkDefs(body){
  const keys=new Set([...body.matchAll(/href="#weather-art-([a-z-]+)"/g)].map(m=>m[1]));
  const defs=[...keys].filter(key=>cityAssets['weather-'+key]).map(key=>
    '<image id="weather-art-'+key+'" width="64" height="64" href="'+cityAssets['weather-'+key]+'"/>');
  if(body.includes('href="#asset-umbrella"')){
    const umbrella=cityAssets['icon-umbrella'];
    if(umbrella)defs.push('<mask id="umbrella-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="12" height="12"><image width="12" height="12" href="'+umbrella+'"/></mask><g id="asset-umbrella"><rect width="12" height="12" class="muted" mask="url(#umbrella-mask)"/></g>');
    else defs.push('<g id="asset-umbrella"><path class="muted" d="M6 1a5 5 0 0 0-5 5h10A5 5 0 0 0 6 1Z"/><path d="M6 5v4a1.5 1.5 0 0 0 3 0" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" class="umbrella-stroke"/></g>');
  }
  return defs.join('');
}
function short(s,n){return [...s].length>n?[...s].slice(0,n-1).join('')+'…':s;}
function temp(v,unit,decimal=false){if(!Number.isFinite(v))return '—';const n=unit==='f'?v*9/5+32:v;return `${decimal?n.toFixed(1):Math.round(n)}°`;}
function percent(v){return !Number.isFinite(v)?'—':`${Math.round(v)}%`;}

const forecastMonths=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
function forecastTime(time,lang,dateChanged){
  const hour=Number(time.slice(11,13)),minute=time.slice(14,16);
  if(dateChanged){
    const month=Number(time.slice(5,7)),day=Number(time.slice(8,10));
    return lang==='en'?forecastMonths[month-1]+' '+day:month+'/'+day;
  }
  const clock=String(lang==='en'?hour%12||12:hour)+(minute==='00'?'':':'+minute);
  if(lang==='en')return clock+(hour<12?' AM':' PM');
  if(minute!=='00')return clock;
  return clock+(lang==='ko'?'시':'時');
}

function rainVisible(o,items){return o.rainDisplay==='always'||(o.rainDisplay!=='never'&&items.some(h=>h.rain>0||condition(h.code)>=4));}
function rainMark(value,x,y,size=10){
  const v=percent(value),w=12+v.length*size*.56;
  return '<g transform="translate('+(x-w/2)+' '+(y-9)+')"><use href="#asset-umbrella" transform="scale(.8)" aria-hidden="true"/><text x="12" y="9" class="muted" font-size="'+size+'">'+v+'</text></g>';
}
function forecastIcon(draw,code,day,label,x,y,scale){
  return '<g data-weather-tooltip="'+escapeXml(label(code))+'" transform="translate('+x+' '+y+') scale('+scale+')"><title>'+escapeXml(label(code))+'</title>'+draw(code,day)+'</g>';
}
function dayForecast(o,days,draw,label,t,y){
  const mode=o.dailyMode??'daily',style=o.dailyStyle??'cards',split=mode==='split';
  const selected=days.slice(0,o.days??2),n=selected.length;if(!n)return {body:'',height:0};
  const words={ko:['일별 예보','오늘','내일','오전','오후','일','월','화','수','목','금','토'],en:['Daily forecast','Today','Tomorrow','AM','PM','Sun','Mon','Tue','Wed','Thu','Fri','Sat'],ja:['日別予報','今日','明日','午前','午後','日','月','火','水','木','金','土']}[o.lang];
  const info=selected.map((d,i)=>({d,i,day:i<2?words[i+1]:words[5+new Date(d.date+'T12:00:00Z').getUTCDay()],date:Number(d.date.slice(5,7))+'/'+Number(d.date.slice(8,10)),parts:mode==='split'?[d.am??{},d.pm??{}]:[mode==='am'?d.am??{}:mode==='pm'?d.pm??{}:d]}));
  const rain=rainVisible(o,info.flatMap(v=>v.parts));
  const all=selected.flatMap(d=>[d.low,d.high]).filter(Number.isFinite),min=all.length?Math.min(...all):0,max=all.length?Math.max(...all):1,span=Math.max(1,max-min);
  const flow=style==='flow',range=style==='range',step=440/n;
  const H=range?54+42*n:flow?(rain?224:204):(rain?158:140);
  const graphY=v=>136-(v-min)/span*44;
  const tag=(x,y,txt,cls='',size=11,anchor='middle')=>'<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" font-size="'+size+'" class="'+cls+'">'+escapeXml(txt)+'</text>';
  let body='<g data-section="daily-forecast" data-daily-style="'+style+'" data-daily-mode="'+mode+'" transform="translate(0 '+y+')"><path class="line" d="M20 0H460"/>'+tag(20,18,words[0],'muted',12,'start');
  if(range){
    body+=info.map(({d,i,day,date,parts})=>{
      const row=28+i*42;let s='<g transform="translate(20 '+row+')"><rect class="'+(i===0?'forecast-today':i===1?'forecast-tomorrow':'forecast-card')+'" width="440" height="38" rx="7"/>'+tag(24,15,day,i===1?'hour-next':'',11)+tag(24,29,date,'muted',9);
      parts.forEach((h,j)=>{const cx=split?66+j*36:84;s+=forecastIcon(draw,h.code,true,label,cx-12,split?1:6,.38);if(split||mode==='am'||mode==='pm')s+=tag(cx,34,words[split?3+j:mode==='am'?3:4],'muted',8);});
      s+=tag(148,23,t(d.low),'tomorrow-low',12)+tag(339,23,t(d.high),'tomorrow-high',12)+'<rect x="170" y="15" width="145" height="6" rx="3" class="forecast-track"/>';
      if(Number.isFinite(d.low)&&Number.isFinite(d.high))s+='<rect x="'+(170+(d.low-min)/span*145)+'" y="15" width="'+Math.max(2,(d.high-d.low)/span*145)+'" height="6" rx="3" class="forecast-range"/>';
      if(rain)parts.forEach((h,j)=>{s+=rainMark(h.rain,397,split?13+j*16:23,9)});
      return s+'</g>';
    }).join('');
  }else{
    body+=info.map(({d,i,day,date,parts})=>{
      const cx=20+(i+.5)*step,x=20+i*step+2,cardH=H-38;
      let s='<g data-forecast-date="'+d.date+'">'+(style==='horizon'?(i?'<path class="hour-divider" d="M'+(x-2)+' 32V'+(H-8)+'"/>':''):'<rect x="'+x+'" y="28" width="'+(step-4)+'" height="'+cardH+'" rx="8" class="'+(i===0?'forecast-today':i===1?'forecast-tomorrow':'forecast-card')+'"/>');
      s+=tag(cx,46,day,i===1?'hour-next':'',12)+tag(cx,61,date,'muted',10);
      parts.forEach((h,j)=>{const ix=split?cx+(j-.5)*step*.48:cx;
        if(split||mode==='am'||mode==='pm')s+=tag(ix,73,words[split?3+j:mode==='am'?3:4],'muted',8);
        const scale=split?.39:.56;s+=forecastIcon(draw,h.code,true,label,ix-32*scale,(split||mode==='am'||mode==='pm')?74:70,scale);
        if(rain)s+=rainMark(h.rain,ix,flow?H-22:137,split?8:10);
      });
      if(!flow)s+=tag(cx-4,118,t(d.low),'tomorrow-low',12,'end')+tag(cx,118,'/','muted',10)+tag(cx+4,118,t(d.high),'tomorrow-high',12,'start');
      return s+'</g>';
    }).join('');
    if(flow){
      for(const [key,cls] of [['high','tomorrow-high'],['low','tomorrow-low']]){
        let prev=null;
        selected.forEach((d,i)=>{
          if(!Number.isFinite(d[key])){prev=null;return;}
          const x=20+(i+.5)*step,py=graphY(d[key])+28;
          if(prev)body+='<path d="M'+prev[0]+' '+prev[1]+'L'+x+' '+py+'" class="forecast-line '+cls+'"/>';
          body+='<circle cx="'+x+'" cy="'+py+'" r="3" class="'+cls+'"/>'+tag(x,py+(key==='high'?-7:13),t(d[key]),cls,10);prev=[x,py];
        });
      }
    }
  }
  return {body:body+'</g>',height:H};
}

const motionCss='.sun-spin{transform-origin:32px 30px;animation:spin 24s linear infinite}.cloud-drift{animation:drift 4s ease-in-out infinite alternate}.fog-drift{animation:drift 3s ease-in-out infinite alternate}.rain-fall{animation:rain 1s linear infinite}.snow-fall{animation:snow 2.4s linear infinite}.star{animation:twinkle 3s ease-in-out infinite}.bolt{animation:bolt 6s linear infinite}@keyframes spin{to{transform:rotate(360deg)}}@keyframes drift{from{transform:translateX(-2px)}to{transform:translateX(3px)}}@keyframes rain{0%{transform:translate(0,-4px);opacity:0}20%{opacity:1}85%{opacity:1}100%{transform:translate(-4px,18px);opacity:0}}@keyframes snow{0%{transform:translate(0,-3px);opacity:0}20%{opacity:1}50%{transform:translate(4px,8px)}90%{opacity:1}100%{transform:translate(-2px,18px);opacity:0}}@keyframes twinkle{50%{opacity:.35}}@keyframes bolt{0%,82%,100%{opacity:.35}85%,92%{opacity:1}}@media(prefers-reduced-motion:reduce){.sun-spin,.cloud-drift,.fog-drift,.rain-fall,.snow-fall,.star,.bolt{animation:none!important}}';
function frame(o,body,title,height=248){
  const light={bg:'#FFFFFF',fg:'#182435',muted:'#526477',line:'#DCE4ED',violet:'#7755F1',tomorrowDay:'#182435',tomorrowMuted:'#64748B',tomorrowLow:'#07549C',tomorrowHigh:'#C04444',tomorrowRain:'#233B68'}, dark={bg:'#161D28',fg:'#E9F0FA',muted:'#A9B8CA',line:'#354254',violet:'#CCB9FF',tomorrowDay:'#E9F0FA',tomorrowMuted:'#A9B8CA',tomorrowLow:'#83C8FF',tomorrowHigh:'#FF9A91',tomorrowRain:'#DCE8FF'};
  const p=o.theme==='custom'?{bg:o.bg,fg:o.fg,muted:o.fg,line:o.accent,violet:'#E8DFFF',tomorrowDay:o.fg,tomorrowMuted:o.fg,tomorrowLow:o.accent,tomorrowHigh:o.fg,tomorrowRain:o.fg}:o.theme==='dark'?dark:light;
  const css=p=>`.bg{fill:${p.bg};stroke:${p.line}}text{fill:${p.fg}}.muted{fill:${p.muted}}.umbrella-stroke{stroke:${p.muted}}.line{stroke:${p.line}}.summary-bg{fill:${p.line};fill-opacity:.17}.metric-tile{fill:${p.line};fill-opacity:.45}.hour-next{fill:${p.violet}}.hour-date{fill:#7A59F1}.hour-divider{stroke:${p.line};stroke-opacity:.65}.forecast-card{fill:${p.line};fill-opacity:.36}.forecast-today{fill:#438BCE;fill-opacity:.15;stroke:#438BCE;stroke-opacity:.35}.forecast-tomorrow{fill:#9272EC;fill-opacity:.16;stroke:#9272EC;stroke-opacity:.4}.forecast-track{fill:${p.line};fill-opacity:.65}.forecast-range{fill:${p.tomorrowLow}}.forecast-line{fill:none;stroke-width:1.8;stroke-linecap:round}.forecast-line.tomorrow-low{stroke:${p.tomorrowLow}}.forecast-line.tomorrow-high{stroke:${p.tomorrowHigh}}.banner-text{fill:#fff}.banner-high{fill:#ffb9ac}.banner-low{fill:#aadeff}.hour-date-text{fill:#FFF}.tomorrow-day{fill:${p.tomorrowDay}}.tomorrow-condition,.tomorrow-label{fill:${p.tomorrowMuted}}.tomorrow-low{fill:${p.tomorrowLow}}.tomorrow-high{fill:${p.tomorrowHigh}}.tomorrow-rain{fill:${p.tomorrowRain}}${o.theme==='custom'?`.accent{fill:${o.accent}}.line{stroke-opacity:.35}.hour-next{paint-order:stroke;stroke:#321274;stroke-width:3px;stroke-linejoin:round}`:''}`;
  const motionGroups={celestial:'.px-star,.star,.sun-spin',clouds:'.px-cloud,.cloud-drift',precipitation:'.px-rain,.px-snow,.px-hail,.px-bolt,.rain-fall,.snow-fall,.bolt',atmosphere:'.px-fog,.px-dust,.fog-drift'};
  const disabled=Object.entries(motionGroups).filter(([key])=>o.motion&&!o.motion.includes(key)).map(([,selectors])=>selectors).join(',');
  const motion=o.animated&&o.style!=='city'?(o.style==='pixel'?pixelCss:motionCss)+(disabled?disabled+'{animation:none!important}':''):'';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="${height}" viewBox="0 0 480 ${height}" role="img" aria-labelledby="title"><title id="title">${escapeXml(title)}</title><style>text{font-family:Arial,'Noto Sans CJK KR','Noto Sans CJK JP',sans-serif}${css(p)}${o.theme==='auto'?`@media(prefers-color-scheme:dark){${css(dark)}}`:''}${motion}</style><defs><clipPath id="precip-clip"><rect x="8" y="43" width="48" height="23"/></clipPath>${o.style==='pixel'&&hasSprites?spriteDefs(body,'icon'):''}${artworkDefs(body)}</defs><rect class="bg" x=".5" y=".5" width="479" height="${height-1}" rx="12"/>${body}</svg>`;
}
function eclipseAnnotation(event,lang,y){
  if(!event)return '';
  const eclipseLabels={
    en:['Partial solar eclipse','Total solar eclipse','Annular solar eclipse','Diamond ring','Penumbral lunar eclipse','Partial lunar eclipse','Total lunar eclipse','Preview'],
    ko:['부분일식','개기일식','금환일식','다이아몬드 링','반영월식','부분월식','개기월식','미리보기'],
    ja:['部分日食','皆既日食','金環日食','ダイヤモンドリング','半影月食','部分月食','皆既月食','プレビュー']
  }[lang];
  const eventIndex={'solar-partial':0,'solar-total':1,'solar-annular':2,'solar-diamond-in':3,'solar-diamond-out':3,'lunar-penumbral':4,'lunar-partial':5,'lunar-total':6};
  if(!Object.hasOwn(eventIndex,event.kind))return '';
  const label=eclipseLabels[eventIndex[event.kind]]+(event.preview?' · '+eclipseLabels[7]:'');
  return `<rect x="20" y="${y}" width="440" height="18" rx="3" fill="#101827" opacity=".82"/><text x="240" y="${y+13}" text-anchor="middle" font-size="11" style="fill:#fff">${escapeXml(label)}</text>`;
}
// Use local civil time and the forecast's daylight windows for an illustrative arc.
export function celestialMotion(weather, date, options) {
  const local = localWeatherTime(weather,date);
  if (!Number.isFinite(local.getTime())) return body => body;
  const day = Math.floor(local.getTime()/86400000);
  const minutes = (local.getTime()-day*86400000)/60000;
  const clock = value => /^([01]\d|2[0-3]):[0-5]\d$/.test(value)
    ? Number(value.slice(0,2))*60+Number(value.slice(3)) : NaN;
  const time = (offset,field) => {
    const key=new Date((day+offset)*86400000).toISOString().slice(0,10);
    const row=weather.days?.find(entry=>entry.date===key);
    return clock(row?.[field] ?? weather[field])+offset*1440;
  };
  const sunrise=time(0,'sunrise'), sunset=time(0,'sunset');
  const night=weather.day===false;
  const start=night&&minutes<sunrise?time(-1,'sunset'):night?sunset:sunrise;
  const end=night&&minutes>=sunrise?time(1,'sunrise'):night?sunrise:sunset;
  if (!Number.isFinite(start+end)||end<=start) return body => body;
  const progress=Math.max(0,Math.min(1,(minutes-start)/(end-start)));
  const moving=options.animated && (!options.motion || options.motion.includes('celestial'));
  return (body,originX,originY,left,right,base,arch) => {
    if(!body)return '';
    const point=p=>[(left+(right-left)*p-originX).toFixed(2),(base-4*arch*p*(1-p)-originY).toFixed(2)];
    const [x,y]=point(progress);
    let css='';
    if(moving&&progress<1){
      const frames=Array.from({length:25},(_,i)=>{
        const [px,py]=point(progress+(1-progress)*i/24);
        return (100*i/24).toFixed(3)+'%{transform:translate('+px+'px,'+py+'px)'+(i===24?';visibility:hidden':'')+'}';
      }).join('');
      css='<style>@keyframes celestial-arc{'+frames+'}.celestial-arc{animation:celestial-arc '+((end-start)*(1-progress)*60).toFixed(2)+'s linear forwards}@media(prefers-reduced-motion:reduce){.celestial-arc{animation:none}}</style>';
    }
    return css+'<g data-celestial-position="'+progress.toFixed(3)+'" transform="translate('+x+' '+y+')"'+(css?' class="celestial-arc"':'')+'>'+body+'</g>';
  };
}
export function renderWeather(o,w,renderTime=new Date(),astronomy=null,metadata=null){
  // Hide decorative scenes, not the forecast's compact weather icons or data.
  if(o.images===false)o={...o,style:'classic',animated:false};
  const weatherIcon=(...args)=>{
    if(o.style==='pixel'&&hasSprites)return pixelIcon(args[0],args[1]);
    const key=weatherArtKey(args[0],args[1]);
    if(o.images!==false&&key&&cityAssets['weather-'+key]){
      const art='<use data-weather-art="'+key+'" href="#weather-art-'+key+'"/>';
      if(args[2]&&o.style==='classic'){
        const k=condition(args[0]);
        if(k===4||k===5||k===6||k===7){
          const cls=k===6?'snow-fall':'rain-fall';
          return art+'<g clip-path="url(#precip-clip)" opacity=".65">'+[19,32,45].map((x,i)=>'<g transform="translate('+x+' 45)"><g class="'+cls+'" style="animation-delay:-'+(i*.27)+'s">'+(k===6?'<circle r="1.5" fill="#b6d9f3"/>':'<path d="M0 0l-2 5" stroke="#65a9e8" stroke-width="1.5"/>')+'</g></g>').join('')+'</g>'+(k===7?'<path class="bolt" d="M34 42l-5 8h5l-3 6 10-10h-6l3-4Z" fill="#f5b942"/>':'');
        }
        if(k===1||k===2||k===3)return '<g class="cloud-drift">'+art+'</g>';
      }
      return art;
    }
    return icon(...args);
  };
  const l=labels[o.lang]; const t=v=>temp(v,o.unit); const label=c=>l.conditions[condition(c)]??l.unknown;
  const title=`${o.showName===false?'':o.name+': '}${temp(w.temperature,o.unit,true)}, ${label(w.code)}`;
  const sections=o.sections??['details','daily','metrics','hourly'];
  const enabled=key=>sections.includes(key);
  const [today,tomorrow]=w.days;
  const forecastDate=today?.date??w.time.slice(0,10);
  const hours=(w.hours??[]).filter(h=>h.time>w.time).slice(0,o.hours??6);
  const extraLabels={
    en:{wind:'Wind speed',direction:'Wind direction',uv:'UV index',pm10:'PM10',pm25:'PM2.5',sunrise:'Sunrise',sunset:'Sunset',hourly:'Hourly forecast'},
    ko:{wind:'풍속',direction:'풍향',uv:'자외선지수',pm10:'미세먼지',pm25:'초미세먼지',sunrise:'일출',sunset:'일몰',hourly:'시간별 예보'},
    ja:{wind:'風速',direction:'風向',uv:'UV指数',pm10:'PM10',pm25:'PM2.5',sunrise:'日の出',sunset:'日の入り',hourly:'時間別予報'}
  }[o.lang];
  const num=(v,suffix='',digits=1)=>Number.isFinite(v)?v.toFixed(digits)+suffix:'—';
  const header='<a href="https://github.com/JSeong2024/ONEUL-WEATHER" aria-label="ONEUL WEATHER on GitHub"><text x="20" y="25" font-size="11" font-weight="700" letter-spacing="1.2" class="muted" text-decoration="underline">ONEUL WEATHER</text></a>'+(o.showName===false?'':'<text x="20" y="49" font-size="18" font-weight="600">'+escapeXml(short(o.name,24))+'</text>');
  const current='<g data-weather-tooltip="'+escapeXml(label(w.code))+'" transform="translate(17 59) scale(1.15)">'+weatherIcon(w.code,w.day,o.animated&&o.style==='classic',Math.max(w.rainAmount??0,w.showers??0,w.snowAmount??0))+'</g><text x="100" y="100" font-size="31" font-weight="700" class="accent">'+temp(w.temperature,o.unit,true)+'</text><text x="102" y="122" font-size="14" class="muted">'+escapeXml(label(w.code))+'</text>';
  const dailyAdvanced=enabled('daily')&&o.days!==0&&o.dailyStyle&&o.dailyStyle!=='summary';
  const showTomorrow=enabled('daily')&&o.days!==0&&tomorrow&&!dailyAdvanced;
  const summary=[];
  if(today&&(enabled('details')||showTomorrow))summary.push([l.today,t(today.low)+' / '+t(today.high)]);
  if(enabled('details'))summary.push([l.feels,temp(w.apparent,o.unit,true)],[l.humidity,percent(w.humidity)],[l.rain,percent(today?.rain)]);
  if(enabled('metrics'))summary.push([extraLabels.pm10,num(w.air?.pm10,' µg/m³')]);
  const summaryStep=summary.length>4?12:15;
  const summaryHeight=15+summary.length*summaryStep;
  const details=summary.length?'<rect class="summary-bg" x="254" y="57" width="206" height="'+summaryHeight+'" rx="7"/>'+summary.map(([label,value],i)=>{
    const row=71+i*summaryStep;
    return '<text x="266" y="'+row+'" font-size="11" class="muted">'+label+'</text><text x="449" y="'+row+'" text-anchor="end" font-size="12" font-weight="600">'+value+'</text>';
  }).join(''):'';
  const currentBlock=current+details;
  let body=currentBlock,y=140;
  const line=()=>'<path class="line" d="M20 '+y+'H460"/>';
  if(enabled('hourly')&&(o.hours??6)>0){
    body+=line()+'<text x="20" y="'+(y+18)+'" class="muted" font-size="12">'+extraLabels.hourly+'</text>';
    const showRain=rainVisible(o,hours),hourFlow=o.hourStyle==='flow',hourCards=o.hourStyle==='cards';
    const values=hours.map(h=>h.temperature).filter(Number.isFinite),lo=values.length?Math.min(...values):0,hi=values.length?Math.max(...values):0;
    const hourY=v=>Number.isFinite(v)?65-(v-lo)/Math.max(1,hi-lo)*18:65;
    const pitch=hourFlow?104:74;
    const columns=Math.min(6,Math.max(1,o.hours??6)),step=440/columns;
    body+=hours.map((h,i)=>{
      const x=20+(i%columns)*step+(step-60)/2,row=y+38+Math.floor(i/columns)*pitch;
      const date=h.time.slice(0,10),priorDate=i?hours[i-1].time.slice(0,10):forecastDate;
      const dateChanged=date!==priorDate;
      const timeClass=dateChanged?'hour-date-text':date>forecastDate?'hour-next':'muted';
      const startsTomorrow=dateChanged&&date===tomorrow?.date;
      const timeLabel=startsTomorrow?l.tomorrow:forecastTime(h.time,o.lang,dateChanged);
      const badgeWidth=startsTomorrow?(o.lang==='en'?62:30):44;
      const badge=dateChanged?'<rect class="hour-date" x="'+(30-badgeWidth/2)+'" y="-13" width="'+badgeWidth+'" height="18" rx="9"/>':'';
      const rainText=showRain?rainMark(h.rain,30,hourFlow?86:61):'';
      const hy=hourFlow?hourY(h.temperature):46;
      const link=hourFlow&&i%columns&&Number.isFinite(h.temperature)&&Number.isFinite(hours[i-1].temperature)?'<path d="M'+(30-step)+' '+hourY(hours[i-1].temperature)+'L30 '+hy+'" class="forecast-line tomorrow-low"/>':'';
      return '<g data-forecast-time="'+escapeXml(h.time)+'" transform="translate('+x+' '+row+')"><title>'+escapeXml(h.time.replace('T',' '))+'</title>'+(hourCards?'<rect x="-4" y="-13" width="68" height="'+(showRain?80:66)+'" rx="7" class="'+(date>forecastDate?'forecast-tomorrow':'forecast-card')+'"/>':'')+(i%columns&&!hourCards&&!hourFlow?'<path class="hour-divider" d="M'+((60-step)/2)+' -12V'+(showRain?65:51)+'"/>':'')+badge+
        '<text x="30" y="0" text-anchor="middle" class="'+timeClass+'" font-size="11" font-weight="700">'+escapeXml(timeLabel)+'</text>'+
        forecastIcon(weatherIcon,h.code,h.day,label,17,6,.42)+link+(hourFlow&&Number.isFinite(h.temperature)?'<circle cx="30" cy="'+hy+'" r="2.5" class="tomorrow-low"/>':'')+'<text x="30" y="'+(hourFlow?hy-5:hy)+'" text-anchor="middle" font-size="12" font-weight="600">'+t(h.temperature)+'</text>'+rainText+'</g>';
    }).join('');
    y+=(hourFlow?(showRain?137:122):(showRain?110:96))+Math.max(0,Math.ceil(hours.length/columns)-1)*pitch;
  }
  if(dailyAdvanced){const daily=dayForecast(o,w.days,weatherIcon,label,t,y);body+=daily.body;y+=daily.height;}
  if(showTomorrow){
    const row=y+29;
    const iconX=o.lang==='en'?88:52;
    const icon=condition(tomorrow.code)>=0
      ? forecastIcon(weatherIcon,tomorrow.code,true,label,iconX,row-14,.28):'';
    const rainLabel={ko:'강수확률',en:'Rain chance',ja:'降水確率'}[o.lang];
    const field=(x,key,name,value)=>'<text x="'+x+'" y="'+row+'" text-anchor="end" font-size="10.5" class="tomorrow-label">'+escapeXml(name)+' <tspan class="tomorrow-'+key+'" font-size="12" font-weight="750">'+escapeXml(value)+'</tspan></text>';
    body+=line()+'<g data-section="tomorrow"><text x="20" y="'+row+'" class="tomorrow-day" font-size="12" font-weight="750">'+l.tomorrow+'</text>'+icon+
      '<text x="'+(iconX+22)+'" y="'+row+'" class="tomorrow-condition" font-size="11">'+escapeXml(label(tomorrow.code))+'</text>'+
      field(310,'low',l.low,t(tomorrow.low))+field(368,'high',l.high,t(tomorrow.high))+field(460,'rain',rainLabel,percent(tomorrow.rain))+'</g>';
    y+=48;
  }
  if(enabled('metrics')){
    const metrics=[
      ['wind',num(w.wind,' m/s')],
      ['direction',num(w.direction,'°',0)],
      ['uv',num(w.uv)],
      ['pm25',num(w.air?.pm25,' µg/m³')],
      ['sunrise',w.sunrise??'—'],
      ['sunset',w.sunset??'—']
    ];
    body+=line()+metrics.map(([key,value],index)=>{
      const x=20+index%3*148;
      const top=y+8+Math.floor(index/3)*38;
      return `<g data-metric="${key}" transform="translate(${x} ${top})"><rect class="metric-tile" width="144" height="34" rx="5"/><text x="6" y="13" class="muted" font-size="10">${extraLabels[key]}</text><text x="6" y="27" font-size="13" font-weight="600">${escapeXml(value)}</text></g>`;
    }).join('');
    y+=90;
  }
  const attribution=(w.kmaUsed?(o.lang==='ko'?'기상청 · ':'KMA · '):'')+'Open-Meteo'+(w.air?' · CAMS ENSEMBLE':'');
  const timeLabel=w.currentSource==='kma'?({en:'Observation time',ko:'관측 시각',ja:'観測時刻'}[o.lang]):l.updated;
  body+=line()+'<text x="20" y="'+(y+18)+'" font-size="9" class="muted">'+escapeXml(attribution)+'</text><text x="460" y="'+(y+18)+'" text-anchor="end" font-size="10" class="muted">'+timeLabel+': '+escapeXml(w.time.replace('T',' '))+'</text><text x="460" y="'+(y+31)+'" text-anchor="end" font-size="9" class="muted">'+escapeXml(short(w.timezone,40))+'</text>';
  let height=y+38;
  if(metadata){
    const statusLabels={en:['Image generated','Update delayed','Last known weather · provider unavailable'],ko:['이미지 생성 시각','갱신 지연','이전 기상 데이터 · API 연결 실패'],ja:['画像生成時刻','更新遅延','前回の気象データ・API 接続失敗']}[o.lang];
    body+='<text x="460" y="'+(y+44)+'" text-anchor="end" font-size="10" class="muted">'+statusLabels[0]+': '+escapeXml(metadata.generatedAt)+'</text>';
    height+=14;
    if(metadata.stale){
      body+='<rect x="20" y="'+(y+53)+'" width="440" height="21" rx="4" fill="#FFF0CF"/><text x="240" y="'+(y+67)+'" text-anchor="middle" font-size="11" font-weight="600" style="fill:#805400">'+statusLabels[metadata.fallback?2:1]+'</text>';
      height+=28;
    }
  }
  if(o.style==='city'){
    const astro=astronomy??getAstronomy(o,renderTime,true);
    const {weather,kind,scene:sceneMode}=citySceneConditions(w,condition(w.code),o.scene,astro.event);
    const shade='<defs><linearGradient id="city-banner-shade" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#07182e" stop-opacity=".38"/><stop offset=".45" stop-color="#07182e" stop-opacity=".10"/><stop offset="1" stop-color="#07182e" stop-opacity=".72"/></linearGradient><radialGradient id="city-reading-shade" cx=".2" cy=".34" r=".72"><stop stop-color="#07182e" stop-opacity=".74"/><stop offset="1" stop-color="#07182e" stop-opacity="0"/></radialGradient></defs><rect x="0" y="0" width="440" height="248" rx="6" fill="url(#city-banner-shade)"/><rect x="0" y="0" width="440" height="248" rx="6" fill="url(#city-reading-shade)"/>';
    const scene=renderCityScene(weather,kind,sceneMode,cityAssets,astro.phase,astro.event,o,astro.event?.preview?undefined:celestialMotion(weather,renderTime,o),renderTime,astro.illumination,shade,astro.track);
    const annotation=eclipseAnnotation(astro.event,o.lang,286);
    if(scene){
      // City artwork is the actual current-weather banner, not a separate decorative panel.
      const bannerHeader='<a href="https://github.com/JSeong2024/ONEUL-WEATHER"><text x="20" y="25" font-size="11" font-weight="700" letter-spacing="1.2" class="muted">ONEUL WEATHER</text></a>';
      const outside=new Set(o.bannerOutside??[]);
      const showPlace=o.showName!==false,placeOutside=showPlace&&outside.has('name');
      const weatherOutside=outside.has('weather'),metricsOutside=outside.has('metrics');
      const place=showPlace?'<text data-banner-group="name" data-placement="'+(placeOutside?'outside':'inside')+'" '+(placeOutside?'x="20" y="49"':'class="banner-text" x="37" y="87"')+' font-size="19" font-weight="800">'+escapeXml(short(o.name,24))+'</text>':'';
      const readingY=showPlace&&!placeOutside?99:80;
      const readWeather=(top,external)=>{
        const cls=external?'':' class="banner-text"',detailCls=external?' class="muted"':cls;
        return '<g data-banner-group="weather" data-placement="'+(external?'outside':'inside')+'"><g data-weather-tooltip="'+escapeXml(label(w.code))+'" transform="translate(37 '+top+') scale(1.12)">'+weatherIcon(w.code,w.day)+'</g><text x="120" y="'+(top+47)+'"'+cls+' font-size="45" font-weight="800">'+temp(w.temperature,o.unit,true)+'</text><text x="122" y="'+(top+69)+'"'+cls+' font-size="15" font-weight="700">'+escapeXml(label(w.code))+'</text>'+
          (enabled('details')?'<text x="122" y="'+(top+87)+'"'+detailCls+' font-size="11" font-weight="600">'+l.feels+' '+temp(w.apparent,o.unit,true)+' · '+l.humidity+' '+percent(w.humidity)+'</text>':'')+'</g>';
      };
      const air=Number.isFinite(w.air?.pm10)?Math.round(w.air.pm10):null;
      const grade=air===null?'':({ko:['좋음','보통','나쁨','매우 나쁨'],en:['Good','Fair','Poor','Very poor'],ja:['良好','普通','悪い','非常に悪い']}[o.lang][air<=30?0:air<=80?1:air<=150?2:3]);
      const cells=[[l.high,t(today?.high),'banner-high','tomorrow-high',76],[l.low,t(today?.low),'banner-low','tomorrow-low',76],[l.shortRain,percent(today?.rain),'banner-text','muted',100],[extraLabels.pm10,air===null?'—':grade+' '+num(w.air.pm10,' µg/m³'),'banner-text','muted',154]];
      const readMetrics=(top,external)=>{
        if(!enabled('metrics'))return '';
        let left=37;
        const panel=external?'<rect x="37" y="'+top+'" width="406" height="43" rx="8" class="metric-tile"/>':'<rect x="37" y="'+top+'" width="406" height="43" rx="8" fill="#fff" fill-opacity=".10" stroke="#fff" stroke-opacity=".22"/>';
        return '<g data-banner-group="metrics" data-placement="'+(external?'outside':'inside')+'">'+panel+cells.map(([name,value,insideCls,outsideCls,width],i)=>{
          const x=left+width/2,divider=i?'<path d="M'+left+' '+(top+7)+'V'+(top+36)+'" '+(external?'class="line"':'stroke="#fff" stroke-opacity=".22"')+'/>':'';
          left+=width;
          return divider+'<text x="'+x+'" y="'+(top+15)+'" text-anchor="middle" class="'+(external?outsideCls:insideCls)+'" font-size="11" font-weight="700">'+escapeXml(name)+'</text><text x="'+x+'" y="'+(top+32)+'" text-anchor="middle"'+(external?(i<2?' class="'+outsideCls+'"':''):' class="banner-text"')+' font-size="'+(i===3?11:14)+'" font-weight="700">'+escapeXml(value)+'</text>';
        }).join('')+'</g>';
      };
      const eventOffset=astro.event?22:0;
      let external='',extra=0;
      if(weatherOutside){
        external+=readWeather(314+eventOffset+extra,true);
        extra+=enabled('details')?104:86;
      }
      if(metricsOutside&&enabled('metrics')){
        external+=readMetrics(314+eventOffset+extra,true);extra+=54;
      }
      const shift=168+eventOffset+extra;
      return frame(o,bannerHeader+scene+place+(weatherOutside?'':readWeather(readingY,false))+(metricsOutside?'':readMetrics(248,false))+eclipseAnnotation(astro.event,o.lang,310)+external+'<g transform="translate(0 '+shift+')">'+body.slice(currentBlock.length)+'</g>',title,height+shift);
    }
  }
  if(o.style==='pixel'){
    const astro=astronomy??getAstronomy(o,renderTime);
    const event=astro.event;
    // Preview changes only the scene, not current conditions or forecast data.
    const sceneWeather=event?.preview?{...w,day:event.kind.startsWith('solar')}:w;
    const scene=renderPixelScene(sceneWeather,event?.preview?0:condition(w.code),o.animated,event?.preview?'auto':o.scene,astro,event?.preview?undefined:celestialMotion(sceneWeather,renderTime,o));
    const annotation=eclipseAnnotation(event,o.lang,183);
    return frame(o,header+scene+annotation+'<g transform="translate(0 156)">'+body+'</g>',title,height+156);
  }
  return frame(o,header+body,title,height);
}
export function renderError(o){const message=labels[o.lang].error;return frame({...o,animated:false},`<text x="20" y="28" font-size="12" class="muted">ONEUL WEATHER</text>${o.showName===false?'':`<text x="20" y="58" font-size="17">${escapeXml(short(o.name,24))}</text>`}<text x="20" y="84" font-size="14" class="muted">${escapeXml(message)}</text>`,message,106);}
