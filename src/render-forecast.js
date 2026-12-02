import {escapeXml,condition,percent} from './render-format.js';

const forecastMonths=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
export function forecastTime(time,lang,dateChanged){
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

export function rainVisible(o,items){return o.rainDisplay==='always'||(o.rainDisplay!=='never'&&items.some(h=>h.rain>0||condition(h.code)>=4));}
export function rainMark(value,x,y,size=10){
  const v=percent(value),w=12+v.length*size*.56;
  return '<g transform="translate('+(x-w/2)+' '+(y-9)+')"><use href="#asset-umbrella" transform="scale(.8)" aria-hidden="true"/><text x="12" y="9" class="muted" font-size="'+size+'">'+v+'</text></g>';
}
export function forecastIcon(draw,code,day,label,x,y,scale){
  return '<g data-weather-tooltip="'+escapeXml(label(code))+'" transform="translate('+x+' '+y+') scale('+scale+')"><title>'+escapeXml(label(code))+'</title>'+draw(code,day)+'</g>';
}
export function dayForecast(o,days,draw,label,t,y){
  const mode=o.dailyMode??'daily',style=o.dailyStyle??'cards',split=mode==='split';
  const selected=days.slice(0,o.days??2),n=selected.length;if(!n)return {body:'',height:0};
  const words={ko:['일별 예보','오늘','내일','오전','오후','일','월','화','수','목','금','토'],en:['Daily forecast','Today','Tomorrow','AM','PM','Sun','Mon','Tue','Wed','Thu','Fri','Sat'],ja:['日別予報','今日','明日','午前','午後','日','月','火','水','木','金','土']}[o.lang];
  const info=selected.map((d,i)=>({d,i,day:i<2?words[i+1]:words[5+new Date(d.date+'T12:00:00Z').getUTCDay()],date:Number(d.date.slice(5,7))+'/'+Number(d.date.slice(8,10)),parts:mode==='split'?[d.am??{},d.pm??{}]:[mode==='am'?d.am??{}:mode==='pm'?d.pm??{}:d]}));
  const rain=rainVisible(o,info.flatMap(v=>v.parts));
  const all=selected.flatMap(d=>[d.low,d.high]).filter(Number.isFinite),min=all.length?Math.min(...all):0,max=all.length?Math.max(...all):1,span=Math.max(1,max-min);
  const flow=style==='flow',range=style==='range',step=440/n;
  const H=range?54+42*n:flow?(rain?224:204):(rain?158:140);
  const graphY=v=>136-(v-min)/span*40;
  const tag=(x,y,txt,cls='',size=11,anchor='middle')=>'<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" font-size="'+size+'" class="'+cls+'">'+escapeXml(txt)+'</text>';
  let body='<g data-section="daily-forecast" data-daily-style="'+style+'" data-daily-mode="'+mode+'" transform="translate(0 '+y+')"><path class="line" d="M20 0H460"/>'+tag(20,18,words[0],'section-heading',14,'start');
  if(range){
    body+=info.map(({d,i,day,date,parts})=>{
      const row=28+i*42;let s='<g transform="translate(20 '+row+')"><rect class="'+'forecast-card'+'" width="440" height="38" rx="7"/>'+tag(24,15,day,i===1?'hour-next':'',11)+tag(24,29,date,'muted',9);
      parts.forEach((h,j)=>{const cx=split?66+j*36:84;s+=forecastIcon(draw,h.code,true,label,cx-12,split?1:6,.38);if(split||mode==='am'||mode==='pm')s+=tag(cx,34,words[split?3+j:mode==='am'?3:4],'muted',8);});
      s+=tag(148,23,t(d.low),'tomorrow-low',12)+tag(339,23,t(d.high),'tomorrow-high',12)+'<rect x="170" y="15" width="145" height="6" rx="3" class="forecast-track"/>';
      if(Number.isFinite(d.low)&&Number.isFinite(d.high)&&d.high>=d.low)s+='<rect x="'+(170+(d.low-min)/span*145)+'" y="15" width="'+Math.max(2,(d.high-d.low)/span*145)+'" height="6" rx="3" class="forecast-range"/>';
      if(rain)parts.forEach((h,j)=>{s+=rainMark(h.rain,397,split?13+j*16:23,9)});
      return s+'</g>';
    }).join('');
  }else{
    body+=info.map(({d,i,day,date,parts})=>{
      const cx=20+(i+.5)*step,x=20+i*step+2,cardH=H-32;
      let s='<g data-forecast-date="'+d.date+'">'+(style==='horizon'?(i?'<path class="hour-divider" d="M'+(x-2)+' 32V'+(H-8)+'"/>':''):'<rect x="'+x+'" y="28" width="'+(step-4)+'" height="'+cardH+'" rx="8" class="'+'forecast-card'+'"/>');
      s+=tag(cx,46,day,i===1?'hour-next':'',n>=5&&o.lang==='en'?10.5:12)+tag(cx,61,date,'muted',10);
      parts.forEach((h,j)=>{const ix=split?cx+(j-.5)*step*.48:cx;
        if(split||mode==='am'||mode==='pm')s+=tag(ix,73,words[split?3+j:mode==='am'?3:4],'muted',8);
        const scale=split?(n>=5?.34:.39):.56;s+=forecastIcon(draw,h.code,true,label,ix-32*scale,(split||mode==='am'||mode==='pm')?74:70,scale);
        if(rain)s+=rainMark(h.rain,ix,flow?H-22:137,split&&n>=5?7.5:split?8:10);
      });
      if(!flow){const size=n>=5?10.5:12;s+=tag(cx-4,118,t(d.low),'tomorrow-low',size,'end')+tag(cx,118,'/','muted',10)+tag(cx+4,118,t(d.high),'tomorrow-high',size,'start');}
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

export function ui141SolarEvents(hours,days,enabled=true){
  if(!enabled||!hours.length)return [];
  const result=[],seen=new Set();
  for(const day of days??[]){
    if(!/^\d{4}-\d{2}-\d{2}$/.test(day.date??''))continue;
    if(day.sunrise===day.sunset)continue;
    for(const key of ['sunrise','sunset']){
      const clock=day[key];if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(clock??''))continue;
      const stamp=day.date+'T'+clock;
      if(seen.has(key+stamp)||stamp<hours[0].time||stamp>hours.at(-1).time)continue;
      const index=hours.findIndex((h,i)=>h.time===stamp||(i<hours.length-1&&h.time<stamp&&stamp<hours[i+1].time));
      if(index>=0){seen.add(key+stamp);result.push({key,clock,index});}
    }
  }
  return result.sort((a,b)=>a.index-b.index||a.clock.localeCompare(b.clock));
}
export function hourlyForecast(o,hours,weatherIcon,label,t,y,forecastDate,tomorrow,l,extraLabels,days=[]){
    let body='<path class="line" d="M20 '+y+'H460"/>'+'<text x="20" y="'+(y+18)+'" class="section-heading" font-size="14">'+extraLabels.hourly+'</text>';
    const showRain=rainVisible(o,hours),hourFlow=o.hourStyle==='flow',hourCards=o.hourStyle==='cards';
    const values=hours.map(h=>h.temperature).filter(Number.isFinite),lo=values.length?Math.min(...values):0,hi=values.length?Math.max(...values):0;
    const hourY=v=>Number.isFinite(v)?65-(v-lo)/Math.max(1,hi-lo)*18:65;
    const solar=ui141SolarEvents(hours,days,o.solarEvents!==false);
    const solarSpace=solar.length?52:0;
    const pitch=(hourFlow?104:74)+solarSpace;
    const columns=Math.min(6,Math.max(1,o.hours??6)),step=440/columns;
    const repeated=new Map();for(const h of hours)repeated.set(h.time,(repeated.get(h.time)??0)+1);
    const occurrences=new Map();
    body+=hours.map((h,i)=>{
      const x=20+(i%columns)*step+(step-60)/2,row=y+38+Math.floor(i/columns)*pitch;
      const date=h.time.slice(0,10),priorDate=i?hours[i-1].time.slice(0,10):forecastDate;
      const dateChanged=date!==priorDate;
      const timeClass=dateChanged?'hour-date-text':date>forecastDate?'hour-next':'muted';
      const startsTomorrow=dateChanged&&date===tomorrow?.date;
      const occurrence=(occurrences.get(h.time)??0)+1;occurrences.set(h.time,occurrence);
      const timeLabel=(startsTomorrow?l.tomorrow:forecastTime(h.time,o.lang,dateChanged))+(repeated.get(h.time)>1?(occurrence===1?'¹':'²'):'');
      const badgeWidth=startsTomorrow?(o.lang==='en'?62:30):44;
      const badge=dateChanged?'<rect class="hour-date" x="'+(30-badgeWidth/2)+'" y="-13" width="'+badgeWidth+'" height="18" rx="9"/>':'';
      const rainText=showRain?rainMark(h.rain,30,hourFlow?86:61):'';
      const events=solar.filter(e=>e.index===i).slice(0,2).map((e,j)=>{const sy=(hourFlow?99:74)+j*24;return '<g data-solar-event="'+e.key+'"><text x="30" y="'+sy+'" text-anchor="middle" font-size="9" font-weight="700" class="solar-clock">'+e.clock+'</text><rect x="4" y="'+(sy+3)+'" width="52" height="12" rx="6" class="solar-pill"/><text x="30" y="'+(sy+12)+'" text-anchor="middle" font-size="8.5" font-weight="700" class="solar-label">'+escapeXml(extraLabels[e.key])+(e.key==='sunrise'?'↑':'↓')+'</text></g>';}).join('');
      const hy=hourFlow?hourY(h.temperature):46;
      const link=hourFlow&&i%columns&&Number.isFinite(h.temperature)&&Number.isFinite(hours[i-1].temperature)?'<path d="M'+(30-step)+' '+hourY(hours[i-1].temperature)+'L30 '+hy+'" class="forecast-line tomorrow-low"/>':'';
      return '<g data-forecast-time="'+escapeXml(h.time)+'" transform="translate('+x+' '+row+')"><title>'+escapeXml(h.time.replace('T',' ')+(Number.isSafeInteger(h.epoch)?' · '+new Date(h.epoch*1000).toISOString().slice(11,16)+' UTC':''))+'</title>'+(hourCards?'<rect x="-4" y="-13" width="68" height="'+(showRain?80:66)+'" rx="7" class="'+(date>forecastDate?'forecast-tomorrow':'forecast-card')+'"/>':'')+(i%columns&&!hourCards&&!hourFlow?'<path class="hour-divider" d="M'+((60-step)/2)+' -12V'+(showRain?65:51)+'"/>':'')+badge+
        '<text x="30" y="0" text-anchor="middle" class="'+timeClass+'" font-size="11" font-weight="700">'+escapeXml(timeLabel)+'</text>'+
        forecastIcon(weatherIcon,h.code,h.day,label,17,6,.42)+link+(hourFlow&&Number.isFinite(h.temperature)?'<circle cx="30" cy="'+hy+'" r="2.5" class="tomorrow-low"/>':'')+'<text x="30" y="'+(hourFlow?hy-5:hy)+'" text-anchor="middle" font-size="12" font-weight="600">'+t(h.temperature)+'</text>'+rainText+events+'</g>';
    }).join('');
    const height=solarSpace+(hourFlow?(showRain?137:122):(showRain?110:96))+Math.max(0,Math.ceil(hours.length/columns)-1)*pitch;

    return {body,height};
}
