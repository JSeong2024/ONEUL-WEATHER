// A deterministic, self-contained 110 × 36 pixel landscape.
// All coordinates are in scene pixels. The parent renderer scales by four.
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
function cloud(x,y,color,shade,animated,delay=0){
  const body=rect(0,3,16,4,color)+rect(3,1,10,5,color)+rect(6,0,4,2,color)+rect(2,7,12,1,shade);
  return group(group(body,animated?'class="px-cloud" style="animation-delay:'+delay+'s"':''),'transform="translate('+x+' '+y+')"');
}
function mountain(start,base,steps,color){
  return steps.map(([x,h,w])=>rect(start+x,base-h,w,h,color)).join('');
}
function tree(x,y,p){
  return rect(x+2,y+5,2,5,p.wood)+rect(x+1,y,4,2,p.tree)+rect(x,y+2,6,4,p.tree)+rect(x+1,y+2,2,2,p.treeLight);
}
function house(p,snow){
  return rect(68,23,15,9,p.wall)+rect(66,23,19,1,p.roof)+rect(68,21,15,2,p.roof)+rect(70,19,11,2,p.roof)+rect(73,18,5,1,p.roof)+rect(74,27,3,5,p.wood)+rect(70,25,3,3,p.window)+rect(79,25,2,3,p.window)+(snow?rect(70,19,11,1,'#e6f0f5')+rect(66,22,19,1,'#e6f0f5'):'');
}
const palettes={
 day:{sky:'#78b8dc',horizon:'#b6dbe4',mount:'#7396a6',hill:'#537f79',grass:'#70975a',edge:'#4e724c',tree:'#315f51',treeLight:'#5d9265',wood:'#705749',wall:'#f0d3aa',roof:'#a75e58',window:'#77a8b9',water:'#74a8c4',foam:'#b6dfeb'},
 night:{sky:'#242e50',horizon:'#414d70',mount:'#3e506b',hill:'#344c57',grass:'#3e6157',edge:'#2b4845',tree:'#263f43',treeLight:'#466759',wood:'#504659',wall:'#77748b',roof:'#67526b',window:'#f5c77c',water:'#3a5e79',foam:'#7799af'},
 wet:{sky:'#708799',horizon:'#a0b1bb',mount:'#71838e',hill:'#506d6e',grass:'#64836a',edge:'#456557',tree:'#365950',treeLight:'#557b61',wood:'#665b53',wall:'#c8c0ae',roof:'#84666b',window:'#e2c894',water:'#7595a8',foam:'#a6becb'},
 snow:{sky:'#8da9c5',horizon:'#c3d7e4',mount:'#849fb5',hill:'#7295a4',grass:'#d6e4eb',edge:'#a0bac9',tree:'#466777',treeLight:'#a5c0ce',wood:'#70666b',wall:'#e0d2c4',roof:'#997d82',window:'#f4c97c',water:'#81a7bf',foam:'#d0e6ef'}
};
export const pixelCss='.px-cloud{animation:px-drift 8s steps(8,end) infinite alternate}.px-star{animation:px-twinkle 3s steps(2,end) infinite}.px-rain{animation:px-rain 1s steps(12,end) infinite}.px-snow{animation:px-snow 4s steps(18,end) infinite}.px-hail{animation:px-rain .85s steps(12,end) infinite}.px-fog{animation:px-drift 7s steps(7,end) infinite alternate}.px-water{animation:px-water 2s steps(3,end) infinite alternate}.px-bolt{animation:px-bolt 9s steps(1,end) infinite}@keyframes px-drift{from{transform:translateX(-2px)}to{transform:translateX(6px)}}@keyframes px-twinkle{50%{opacity:.4}}@keyframes px-rain{from{transform:translate(0,-36px)}to{transform:translate(-9px,36px)}}@keyframes px-snow{0%{transform:translate(0,-36px)}50%{transform:translate(3px,0)}100%{transform:translate(-2px,36px)}}@keyframes px-water{to{transform:translateX(3px)}}@keyframes px-bolt{0%,90%,94%,100%{opacity:0}91%,93%{opacity:.9}}@media(prefers-reduced-motion:reduce){.px-cloud,.px-star,.px-rain,.px-snow,.px-hail,.px-fog,.px-water,.px-bolt{animation:none!important}}';

export function renderPixelScene(w,kind,animated){
  const snow=kind===6, storm=kind===7, wet=kind===4||kind===5||storm, fog=kind===3;
  const night=w.day===false, cloudy=kind===1||kind===2||fog||wet||snow||kind<0;
  const p=night?palettes.night:snow?palettes.snow:wet||fog||kind===2||kind<0?palettes.wet:palettes.day;
  const phase=moonPhase(w.time,w.utcOffsetSeconds);
  let sky=rect(0,0,110,36,p.sky)+rect(0,17,110,9,p.horizon);
  if(night&&!wet&&!snow&&!fog&&kind!==2&&kind>=0){
    sky+=moon(phase);
    for(const [x,y] of [[8,5],[23,9],[35,4],[47,13],[61,6],[76,3],[103,12]])sky+=group(rect(x,y,1,1,'#e7e2bc'),animated?'class="px-star" style="animation-delay:-'+(x%7)/2+'s"':'');
  }else if(!night&&(kind===0||kind===1)){
    sky+=rect(90,5,8,10,'#ffdf83')+rect(88,7,12,6,'#ffdf83')+rect(90,7,3,2,'#fff0b3');
  }
  if(kind>=0){
    sky+=cloud(8,5,night?'#62718b':'#e1edf0',night?'#4c5c78':'#b7d0da',animated,-1);
    if(cloudy)sky+=cloud(45,9,night?'#66738a':wet?'#b0bdc6':'#e4eef0',night?'#45536b':'#899faa',animated,-4)+cloud(85,2,night?'#64728a':'#c6d7de',night?'#4a5971':'#9aafb9',animated,-6);
  }
  const peaks=[[0,3,5],[5,6,5],[10,9,5],[15,12,5],[20,15,5],[25,18,6],[31,15,5],[36,12,5],[41,9,5],[46,6,6],[52,3,5]];
  let land=mountain(-12,27,peaks,p.mount)+mountain(48,27,peaks,p.mount)+mountain(10,29,peaks.map(([x,h,b])=>[x,Math.max(2,h-6),b]),p.hill);
  land+=rect(0,28,110,8,snow?(night?'#9aafc7':p.grass):p.grass)+rect(0,35,110,1,p.edge);
  for(const [x,y] of [[5,20],[14,23],[31,21],[55,23],[90,20],[101,23]])land+=tree(x,y,p);
  land+=house(p,snow)+rect(76,32,4,4,snow?'#a7bbc9':'#baa48b');
  land+=rect(0,32,28,4,p.water)+rect(0,33,35,3,p.water)+rect(2,34,38,2,p.water);
  land+=group(rect(4,33,8,1,p.foam)+rect(18,35,9,1,p.foam),animated?'class="px-water"':'');
  for(const x of [40,46,60,85,94,106])land+=rect(x,33,2,1,snow?'#f4f9fc':p.edge);
  let effects='';
  if(fog){for(const [x,y,width] of [[0,12,44],[28,18,52],[0,24,75]])effects+=group(rect(x,y,width,2,'#e0e7ec')+rect(x+12,y+3,width-10,1,'#e0e7ec'),(animated?'class="px-fog" ':'')+'opacity=".45"');}
  if(wet||snow){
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
    if(wet)effects+=rect(45,34,5,1,p.foam)+rect(88,34,6,1,p.foam);
  }
  return '<svg x="20" y="60" width="440" height="144" viewBox="0 0 110 36" overflow="hidden" shape-rendering="crispEdges" data-style="pixel">'+sky+land+effects+'</svg>';
}
