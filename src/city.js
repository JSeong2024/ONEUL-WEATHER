import {civilStamp} from './weather.js';
import {resolveCityScene,composeLayeredCity,renderLayerClouds} from './city-layer-renderer.js';
// Filenames match the exported pack. Clear day is the original reference image.
export const cityFiles = Object.freeze({
  'clear-day': '00_clear-day.webp',
  'clear-night': '01_clear-night.webp',
  'clear-dawn': '11_clear-dawn.webp',
  'clear-dusk': '12_clear-dusk.webp',
  'overcast-day': '02_overcast-day.webp',
  'overcast-night': '03_overcast-night.webp',
  'rain-day': '04_rain-day.webp',
  'rain-night': '05_rain-night.webp',
  'snow-day': '06_snow-day.webp',
  'snow-night': '07_snow-night.webp',
  fog: '08_fog.webp',
  dust: '09_dust.webp',
  'partly-cloudy-day': '10_partly-cloudy-day.webp'
});

export function isCityWebP(bytes) {
  return bytes.length >= 20 && bytes.length <= 1_000_000 &&
    String.fromCharCode(...bytes.subarray(0, 4)) === 'RIFF' &&
    String.fromCharCode(...bytes.subarray(8, 12)) === 'WEBP';
}

// Transparent effect sheets: [filename, maximum width, maximum height, maximum bytes].
export const cityEffectFiles=Object.freeze({
  'cloud-wispy-day':['cloud-wispy-day.webp',384,128,25000],
  'cloud-soft-day':['cloud-soft-day.webp',384,128,25000],
  'cloud-wispy-night':['cloud-wispy-night.webp',384,128,25000],
  'cloud-soft-night':['cloud-soft-night.webp',384,128,25000],
  'fog-ribbon':['fog-ribbon.webp',768,160,40000],
  'lightning':['lightning.webp',192,256,30000]
});
export function isCityEffectWebP(bytes,key){
  const spec=cityEffectFiles[key];
  if(!spec||!isCityWebP(bytes)||bytes.length>spec[3])return false;
  const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  if(v.getUint32(4,true)+8!==bytes.length)return false;
  const tag=String.fromCharCode(...bytes.subarray(12,16));
  let width,height,alpha=false;
  if(tag==='VP8X'&&bytes.length>=30&&v.getUint32(16,true)===10){
    if(bytes[20]&2)return false; // no animated WebP
    alpha=!!(bytes[20]&16);
    width=1+bytes[24]+(bytes[25]<<8)+(bytes[26]<<16);
    height=1+bytes[27]+(bytes[28]<<8)+(bytes[29]<<16);
  }else if(tag==='VP8L'&&bytes.length>=25&&bytes[20]===47){
    const bits=v.getUint32(21,true);
    width=1+(bits&0x3fff);height=1+((bits>>>14)&0x3fff);alpha=!!(bits&0x10000000);
  }else return false;
  return alpha&&width<=spec[1]&&height<=spec[2];
}
export function cityEffectKeys(weather,kind,scene,options,eclipse=false){
  if(!options?.animated||scene==='dust')return [];
  const enabled=name=>!options.motion||options.motion.includes(name);
  if((kind===1||(kind===2&&weather.code!==3))&&enabled('clouds')&&!eclipse){
    const time=weather.day===false?'night':'day';
    return ['cloud-wispy-'+time,'cloud-soft-'+time];
  }
  if(kind===3&&enabled('atmosphere'))return ['fog-ribbon'];
  if(kind===7&&enabled('atmosphere'))return ['lightning'];
  return [];
}

export function localWeatherTime(weather, date) {
  const stamp=civilStamp(Math.floor(date.getTime()/1000),weather.timezone,weather.utcOffsetSeconds);
  return stamp?new Date(stamp+'Z'):new Date(NaN);
}

function twilightBackground(weather, date) {
  if (!date) return null;
  const local = localWeatherTime(weather, date);
  if (!Number.isFinite(local.getTime())) return null;
  const day = weather.days?.find(entry => entry.date === local.toISOString().slice(0, 10));
  const minute = local.getUTCHours() * 60 + local.getUTCMinutes();
  const clock = value => /^([01]\d|2[0-3]):[0-5]\d$/.test(value)
    ? Number(value.slice(0, 2)) * 60 + Number(value.slice(3)) : NaN;
  const fallback=weather.currentEpoch==null||weather.time?.slice(0,10)===local.toISOString().slice(0,10);
  const sunrise = clock(day?.sunrise ?? (fallback?weather.sunrise:null));
  const sunset = clock(day?.sunset ?? (fallback?weather.sunset:null));
  if (minute >= sunrise - 30 && minute < sunrise) return 'clear-dawn';
  if (minute >= sunset && minute < sunset + 30) return 'clear-dusk';
  return null;
}

export function cityBackgrounds(weather, kind, scene, date, event) {
  const time = weather.day === false ? 'night' : 'day';
  const fallback = 'clear-' + time;
  const cloudy = 'overcast-' + time;
  if (scene === 'dust') return ['dust', cloudy, fallback];
  if (kind === 0) {
    const twilight = event?.preview || event?.visible ? null : twilightBackground(weather, date);
    return twilight ? [twilight, fallback] : [fallback];
  }
  if (kind === 1 && weather.code !== 2 && time === 'day') return ['partly-cloudy-day', cloudy, fallback];
  if (kind === 3) return ['fog', cloudy, fallback];
  if (kind === 6) return ['snow-' + time, cloudy, fallback];
  if ([4, 5, 7].includes(kind)) return ['rain-' + time, cloudy, fallback];
  return [cloudy, fallback];
}

const moonNames = ['new','waxing-crescent','first-quarter','waxing-gibbous','full','waning-gibbous','last-quarter','waning-crescent'];

export const cityMoonFiles = Object.freeze(Object.fromEntries(
  moonNames.slice(1).map(name => ['moon-' + name, name + '.webp'])
));

export const cityEclipseFiles = Object.freeze({
  'solar-partial': 'solar-partial.png',
  'solar-total': 'solar-total.png',
  'solar-annular': 'solar-annular.png',
  'solar-diamond-in': 'solar-diamond.png',
  'solar-diamond-out': 'solar-diamond.png',
  'lunar-penumbral': 'lunar-penumbral.png',
  'lunar-partial': 'lunar-partial.png',
  'lunar-total': 'lunar-total.png'
});

export function isCityEclipsePNG(bytes) {
  if (bytes.length < 33 || bytes.length > 260_000) return false;
  const header = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  return header.getUint32(0) === 0x89504e47 && header.getUint32(4) === 0x0d0a1a0a &&
    header.getUint32(8) === 13 && header.getUint32(12) === 0x49484452 &&
    header.getUint32(16) === 256 && header.getUint32(20) === 256 &&
    bytes[24] === 8 && bytes[25] === 6;
}

export function citySceneConditions(weather, kind, scene, event) {
  return event?.preview
    ? {weather: {...weather, code: 0, day: event.kind.startsWith('solar-')}, kind: 0, scene: 'auto'}
    : {weather, kind, scene};
}

export function cityEclipseFile(weather, kind, scene, event) {
  if (!event?.visible || scene === 'dust') return null;
  const solar = event.kind.startsWith('solar-');
  const day = weather.day !== false;
  if (solar !== day || (kind !== 0 && !(day && kind === 1))) return null;
  return Object.hasOwn(cityEclipseFiles, event.kind) ? cityEclipseFiles[event.kind] : null;
}

export function cityMoonPhase(phase) {
  return Number.isFinite(phase)
    ? moonNames[((Math.round(phase * 8) % 8) + 8) % 8]
    : null;
}

function citySky(weather, kind, phase, assets, illumination) {
  if (weather.day !== false) {
    if (kind !== 0 && kind !== 1) return '';
    return '<g data-city-celestial="sun" transform="translate(92 53)" aria-hidden="true"><defs><radialGradient id="city-sun-halo"><stop stop-color="#FFF1B6" stop-opacity=".7"/><stop offset="1" stop-color="#FFF1B6" stop-opacity="0"/></radialGradient><radialGradient id="city-sun-disc" cx=".42" cy=".38" r=".66"><stop stop-color="#FFFDF0"/><stop offset=".72" stop-color="#FFF3BC"/><stop offset="1" stop-color="#FFD986"/></radialGradient></defs><circle r="27" fill="url(#city-sun-halo)"/><circle r="12" fill="url(#city-sun-disc)"/></g>';
  }
  if (kind !== 0) return '';
  const phaseName = cityMoonPhase(phase);
  if (!phaseName) return '';
  const fraction = Number.isFinite(illumination)
    ? Math.max(0, Math.min(1, illumination))
    : (1 - Math.cos(phase * 2 * Math.PI)) / 2;
  const opening = `<g data-city-celestial="moon" data-moon-phase="${phaseName}" data-moon-illumination="${fraction.toFixed(4)}" aria-hidden="true"`;
  if (fraction === 0) return opening + '/>';

  const sprite = assets['moon-full'];
  const radius = sprite ? 13.45 : 14;
  const limb = phase > .5 ? 0 : 1;
  const curvature = 1 - 2 * fraction;
  const terminator = Math.abs(curvature) < 1e-8 ? `L0 ${-radius}`
    : `A${radius * Math.abs(curvature)} ${radius} 0 0 ${curvature > 0 ? 1 - limb : limb} 0 ${-radius}`;
  const disc = sprite ? `<image x="-18" y="-18" width="36" height="36" href="${sprite}"/>`
    : '<circle r="14" fill="#FFEFCA"/>';
  const discRef = '<use href="#city-moon-disc"/>';
  const lit = fraction === 1 ? disc : `<g clip-path="url(#city-moon-lit)">${discRef}</g>`;
  if (fraction === 1) return `${opening} transform="translate(92 53)">${lit}</g>`;
  return `${opening} transform="translate(92 53)"><defs><g id="city-moon-disc">${disc}</g><clipPath id="city-moon-lit"><path d="M0 ${-radius} A${radius} ${radius} 0 0 ${limb} 0 ${radius} ${terminator} Z"/></clipPath><filter id="city-moon-shadow" color-interpolation-filters="sRGB"><feComponentTransfer><feFuncR type="linear" slope=".16"/><feFuncG type="linear" slope=".20"/><feFuncB type="linear" slope=".30"/></feComponentTransfer></filter></defs><g filter="url(#city-moon-shadow)">${discRef}</g>${lit}</g>`;
}


function cityWeatherMotion(weather, kind, scene, options, assets, eclipse=false, skipClouds=false) {
  if (!options?.animated || scene === 'dust') return '';
  const enabled = name => !options.motion || options.motion.includes(name);
  let layers = '';
  const keys=cityEffectKeys(weather,kind,scene,options,eclipse);
  const [wispy,soft]=keys;
  if (soft && !skipClouds) {
    const color = weather.day === false ? '#8497ba' : '#ecf4ff';
    const fallback = '<path d="M0 22Q17 13 33 17Q45 3 61 13Q78 -1 99 12Q123 9 136 22Q147 24 154 26H10Z" fill="'+color+'"/>';
    const cloud=(key)=>assets[key]?'<image data-city-artwork="'+key+'" width="160" height="60" href="'+assets[key]+'"/>':fallback;
    layers += '<g data-city-effect="clouds" clip-path="url(#city-sky-motion)" opacity="'+(weather.day===false?'.42':'.64')+'"><g transform="translate(0 -8)"><g style="animation:city-cloud 73s linear -18s infinite">'+cloud(wispy)+'</g></g><g transform="translate(0 29)"><g style="animation:city-cloud 81s linear -16s infinite">'+cloud(soft)+'</g></g></g>';
  }
  if (enabled('precipitation') && [4, 5, 6, 7].includes(kind)) {
    const snow = kind === 6;
    const amount = snow ? weather.snowAmount : Math.max(weather.rainAmount ?? 0, weather.showers ?? 0);
    const count = (snow ? 23 : 35) + Math.min(24, Math.floor(Math.max(0, amount || 0) * 4));
    const period = snow ? 11 : 1.4;
    const shapes = Array.from({length:count}, (_, i) => {
      const x = 6 + (i * 73 + i * i * 13) % 205;
      const y = 3 + (i * 149 + i * i * 7) % 239;
      return snow ? '<circle cx="'+x+'" cy="'+y+'" r="'+(.65+i%4*.22)+'"/>' : '<path d="M'+x+' '+y+'l-3 11"/>';
    }).join('');
    layers += '<defs><pattern id="city-precip-tile" width="220" height="256" patternUnits="userSpaceOnUse" '+(snow?'fill="#edf7ff"':'stroke="#e0edff" stroke-width=".8"')+'>'+shapes+'</pattern></defs>';
    layers += '<g data-city-effect="'+(snow?'snow':'rain')+'" opacity="'+(snow?.47:.32)+'">'+[0,1].map(i=>'<g transform="translate('+i*43+' 0)"><g style="'+(snow?'animation:city-sway '+(4+i)+'s ease-in-out infinite alternate':'')+'"><rect x="-100" y="-256" width="650" height="800" fill="url(#city-precip-tile)" style="animation:city-fall '+(period*(1+i*.24))+'s linear -'+(.5+i*.37)+'s infinite"/></g></g>').join('')+'</g>';
  }
  if (keys.includes('fog-ribbon')) {
    const fog=assets['fog-ribbon'];
    const shapes=fog
      ? '<defs><image id="city-fog-art" data-city-artwork="fog-ribbon" width="260" height="144" href="'+fog+'"/></defs><g style="animation:city-fog 36s ease-in-out -9s infinite"><use href="#city-fog-art" x="-30" y="86"/></g><g style="animation:city-fog 43s ease-in-out -27s infinite reverse"><use href="#city-fog-art" x="85" y="106"/></g>'
      : '<defs><radialGradient id="city-mist"><stop stop-color="#edf4ff" stop-opacity=".64"/><stop offset="1" stop-color="#dce8fa" stop-opacity="0"/></radialGradient></defs><ellipse cx="104" cy="153" rx="142" ry="26" fill="url(#city-mist)" style="animation:city-fog 36s ease-in-out -9s infinite"/><ellipse cx="99" cy="173" rx="146" ry="20" fill="url(#city-mist)" style="animation:city-fog 43s ease-in-out -27s infinite reverse"/>';
    layers += '<defs><clipPath id="city-river-motion"><rect width="302" height="248"/></clipPath></defs><g data-city-effect="fog" clip-path="url(#city-river-motion)" opacity=".96">'+shapes+'</g>';
  }
  if (keys.includes('lightning')) {
    const bolt = assets.lightning?'<image data-city-artwork="lightning" x="57" y="0" width="66" height="104" href="'+assets.lightning+'"/>':'<path d="M89 14l9 21-7 9 13 16-8 10 9 15-11 11 4 20m6-56 12 10 9 2M96 70l-13 9-5 12" stroke="#e8f4ff" stroke-width="1.2" fill="none"/>';
    layers += '<defs><g id="city-bolt-art">'+bolt+'</g></defs><g data-city-effect="lightning" clip-path="url(#city-sky-motion)"><g style="animation:city-flash 32s linear infinite"><use href="#city-bolt-art"/></g><g transform="translate(313 5) scale(-1 .92)"><g style="animation:city-flash 32s linear -18s infinite"><use href="#city-bolt-art"/></g></g></g>';
  }
  if (!layers) return '';
  return '<style>@keyframes city-cloud{from{transform:translateX(-170px)}to{transform:translateX(456px)}}@keyframes city-fall{from{transform:translateY(-256px)}to{transform:translateY(0)}}@keyframes city-sway{from{transform:translateX(-6px)}to{transform:translateX(6px)}}@keyframes city-fog{0%,100%{transform:translateX(-18px)}50%{transform:translateX(18px)}}@keyframes city-flash{0%,14%,15.6%,100%{opacity:0}14.24%{opacity:.9}14.65%{opacity:.4}}@media(prefers-reduced-motion:reduce){[data-city-motion]{display:none}}</style><defs><clipPath id="city-sky-motion"><path d="M0 0H370V20H339L300 56V117L0 117Z"/></clipPath></defs><g data-city-motion="" aria-hidden="true" clip-path="url(#city-scene-clip)">'+layers+'</g>';
}


const clampSky=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
function moonOpacity(sunAlt){
  if(sunAlt<=-18)return 1;
  if(sunAlt<=0)return 1-(sunAlt+18)*.35/18;
  return Math.max(.22,.65-sunAlt*.43/45);
}
function starOpacity(sunAlt,bright){return clampSky((-sunAlt-(bright?4:9))/(bright?14:9));}
const fmt=n=>Number(n.toFixed(4));
function skyMotion(track,options){
  const samples=track.samples,first=samples[0],duration=(samples.at(-1).t-first.t)/1000;
  const animated=duration>0&&options.animated&&(!options.motion||options.motion.includes('celestial'));
  const keys=samples.map(s=>fmt((s.t-first.t)/Math.max(1,duration*1000))).join(';');
  const anim=(attribute,values,transform=null)=>{
    if(!animated)return '';
    const tag=transform?'animateTransform':'animate';
    return '<'+tag+' attributeName="'+attribute+'"'+(transform?' type="'+transform+'"':'')+' values="'+values.join(';')+'" keyTimes="'+keys+'" dur="'+fmt(duration)+'s" calcMode="linear" fill="freeze"/>';
  };
  return {samples,first,animated,anim};
}
function trackMoon(track,motion,assets){
  const {samples,first,anim}=motion;
  const sprite=assets['moon-full'],r=sprite?13.45:14,k=.55228475;
  const disc=sprite?'<image x="-18" y="-18" width="36" height="36" href="'+sprite+'"/>':'<circle r="14" fill="#FFEFCA"/>';
  // Fixed cubic topology: the signed terminator radius varies continuously through quarter Moon.
  const shape=f=>{
    const q=r*(1-2*f);
    return 'M0 '+(-r)+' C'+fmt(k*r)+' '+(-r)+' '+r+' '+fmt(-k*r)+' '+r+' 0 C'+r+' '+fmt(k*r)+' '+fmt(k*r)+' '+r+' 0 '+r+' C'+fmt(k*q)+' '+r+' '+fmt(q)+' '+fmt(k*r)+' '+fmt(q)+' 0 C'+fmt(q)+' '+fmt(-k*r)+' '+fmt(k*q)+' '+(-r)+' 0 '+(-r)+' Z';
  };
  let last=first.tilt;
  const tilt=samples.map((s,i)=>{if(i)last+=((s.tilt-last+180)%360+360)%360-180;return fmt(last);});
  const shadow=samples.map(s=>fmt(clampSky((-s.sun.alt-1)/17)));
  const shapes=samples.map(s=>shape(s.illumination));
  return '<g data-city-celestial="moon" data-moon-phase="'+cityMoonPhase(first.phase)+'" data-moon-illumination="'+first.illumination.toFixed(4)+'" data-moon-tilt="'+tilt[0]+'"><defs><g id="city-track-moon-disc">'+disc+'</g><clipPath id="city-track-moon-lit"><path d="'+shapes[0]+'" transform="rotate('+tilt[0]+')">'+anim('d',shapes)+anim('transform',tilt,'rotate')+'</path></clipPath><filter id="city-track-moon-shadow" color-interpolation-filters="sRGB"><feComponentTransfer><feFuncR type="linear" slope=".16"/><feFuncG type="linear" slope=".20"/><feFuncB type="linear" slope=".30"/></feComponentTransfer></filter></defs><g filter="url(#city-track-moon-shadow)" opacity="'+shadow[0]+'">'+anim('opacity',shadow)+'<use href="#city-track-moon-disc"/></g><g clip-path="url(#city-track-moon-lit)"><use href="#city-track-moon-disc"/></g></g>';
}
export function ui141Projection(rawX,alt,options={}){
  const outside=new Set(options.bannerOutside??['metrics']);
  const x=((rawX%404)+404)%404;
  const weatherInside=!outside.has('weather'),nameInside=options.showName!==false&&!outside.has('name');
  const strength=weatherInside?1:nameInside?.45:0;
  const weight=strength*Math.pow(Math.sin(Math.PI*x/404),2)*Math.exp(-Math.pow((x-145)/95,2))*Math.max(0,Math.min(1,alt/15));
  const y=108-92*alt/90;
  return [rawX+65*weight,y-Math.min(45*weight,Math.max(0,y-14))];
}
function trackedSky(track,options,assets,kind,scene,eclipse,event){
  if(scene==='dust'||![0,1].includes(kind))return '';
  const motion=skyMotion(track,options),{samples,first,anim}=motion;
  const renderBody=(name,body)=>{
    let az=first[name].az;
    const positions=samples.map((s,i)=>{
      if(i)az+=((s[name].az-az+180)%360+360)%360-180;
      return ui141Projection(18+az/360*404,s[name].alt,options).map(fmt);
    });
    const opacity=samples.map(s=>fmt(s[name+'Visibility']*(name==='moon'?moonOpacity(s.sun.alt):1)*(kind===1?.76:1)));
    const transforms=positions.map(p=>p.join(' '));
    const id='city-track-'+name;
    // Wrap the panorama at north; neighboring copies prevent an interpolation jump.
    return '<defs><g id="'+id+'" data-celestial-altitude="'+fmt(first[name].alt)+'" data-celestial-azimuth="'+fmt(first[name].az)+'" opacity="'+opacity[0]+'" transform="translate('+transforms[0]+')">'+anim('opacity',opacity)+anim('transform',transforms,'translate')+body+'</g></defs>'+[-404,0,404].map(x=>'<use href="#'+id+'" x="'+x+'"/>').join('');
  };
  const sun=citySky({day:true},0,first.phase,assets,first.illumination).replace('transform="translate(92 53)"','');
  const eclipseBody=eclipse?.replace('transform="translate(92 53)"','');
  const solar=event?.kind?.startsWith('solar-');
  return '<g data-city-sky-track="20" data-track-end="'+track.endsAt+'" clip-path="url(#city-scene-clip)">'+renderBody('sun',eclipseBody&&solar?eclipseBody:sun)+renderBody('moon',eclipseBody&&!solar?eclipseBody:trackMoon(track,motion,assets))+'</g>';
}

// Fixed positions in the unobstructed sky; only opacity changes, never position.
function cityStars(weather,kind,scene,key,options,event,track=null){
  if((!track&&(weather.day!==false||key!=='clear-night'))||kind!==0||scene==='dust'||event?.kind?.startsWith('solar-')||!options?.animated||(options.motion&&!options.motion.includes('celestial')))return '';
  const motion=track?skyMotion(track,options):null;
  if(motion&&!motion.samples.some(s=>s.sun.alt<-4))return '';
  const stars=[
    [21,17,.7],[44,35,.9],[129,19,.7],[156,45,.85],[190,12,1.28,true],[220,33,.65],
    [257,18,.8],[283,39,1],[312,12,.7],[342,8,.85],[13,59,.65],
    [9,28,.42],[35,8,.48],[58,20,.55],[75,9,.42],[94,25,.44],[108,11,.56],
    [146,8,.39],[167,21,.53],[207,15,.44],[234,9,.46],[273,6,.54],[303,24,.4],
    [25,43,.51],[66,37,.43],[111,38,.54],[135,32,.38],[177,37,.45],[200,48,.58],
    [237,44,.5],[261,34,.38],[291,45,.48],[35,73,.48],[53,53,.43],[81,69,.44],
    [119,63,.51],[145,73,.44],[173,60,.42],[193,78,.48],[212,62,.5],[236,81,.42],
    [255,64,.48],[275,59,.41]
  ];
  return '<style>@keyframes city-star-twinkle{0%,100%{opacity:.20}50%{opacity:.90}}@media(prefers-reduced-motion:reduce){.city-star{animation:none!important;opacity:.5}}</style><g data-city-stars="" aria-hidden="true" fill="#fff5de" clip-path="url(#city-scene-clip)">'+stars.map(([x,y,r,polaris],i)=>{
    const values=motion?.samples.map(s=>fmt(starOpacity(s.sun.alt,r>=.7)));
    const wrap=values?'<g opacity="'+values[0]+'">'+motion.anim('opacity',values):'';
    return wrap+'<circle class="city-star"'+(polaris&&(options.lat??0)>=0?' data-city-polaris="" fill="#cce9ff"':'')+' cx="'+x+'" cy="'+y+'" r="'+r+'" opacity=".5" style="animation:city-star-twinkle '+(3.2+(i%5)*.73).toFixed(2)+'s ease-in-out -'+(i*.67).toFixed(2)+'s infinite"/>'+(values?'</g>':'');}).join('')+'</g>';
}

// Selected IMO calendar maxima in UTC. The Perseids use the midpoint of the forecast interval.
// https://www.imo.net/calendar/
const meteorPeaks = [
  '2026-12-14T14:00:00Z', // Geminids
  '2026-12-22T22:00:00Z', // Ursids
  '2027-01-04T03:25:00Z', // Quadrantids
  '2027-08-13T09:00:00Z'  // Perseids
].map(value => Date.parse(value));

function cityMeteor(date) {
  const time = date?.getTime();
  if (!meteorPeaks.some(peak => Math.abs(peak - time) <= 86400000)) return '';

  // Vary the path between render windows while keeping repeat SVG requests cacheable.
  let seed = Math.floor(time / 300000);
  const random = (min,max) => {
    seed = (Math.imul(seed,1664525) + 1013904223) >>> 0;
    return min + (max-min)*seed/4294967296;
  };
  const dx = random(90,142.5)*(random(0,1)<.5?-1:1);
  const dy = random(36,55.5);
  const x = dx>0 ? random(56,155) : random(162.5,250);
  const y = random(19,30);
  const angle = Math.atan2(dy,dx)*180/Math.PI;
  const period = random(60,180).toFixed(2);
  const end = 120/Number(period);
  const from = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
  const to = `translate(${(x+dx).toFixed(1)}px,${(y+dy).toFixed(1)}px)`;
  return `<style>@keyframes city-meteor-flight{0%{transform:${from};opacity:0}${end*.14}%{opacity:1}${end*.65}%{opacity:1}${end}%{transform:${to};opacity:0}100%{transform:${to};opacity:0}}@media(prefers-reduced-motion:reduce){.city-meteor{display:none}}</style><defs><linearGradient id="city-meteor-trail"><stop stop-color="#d9edff" stop-opacity="0"/><stop offset=".7" stop-color="#ddf0ff" stop-opacity=".45"/><stop offset="1" stop-color="#fff8e7"/></linearGradient></defs><g class="city-meteor" data-city-meteor="" aria-hidden="true" opacity="0" style="animation:city-meteor-flight ${period}s linear ${period}s infinite"><g transform="rotate(${angle.toFixed(1)})"><path d="M-38 0Q-13 -.95 0 -.525L0 .525Q-13 .95 -38 0Z" fill="url(#city-meteor-trail)"/><circle r="1.05" fill="#dcecff" opacity=".36"/><circle r=".575" fill="#fff8e7"/></g></g>`;
}

export function renderCityScene(weather, kind, scene, assets, phase, event, options, orbit=body=>body, date, illumination, shade='', track=null) {
  const key = cityBackgrounds(weather, kind, scene, date, event).find(candidate => assets[candidate]);
  const selection=resolveCityScene(weather,kind,scene,assets,options,date?localWeatherTime(weather,date):null,event);
  if (!key && selection.mode!=='layered') return '';
  const file = cityEclipseFile(weather, kind, scene, event);
  const sprite = file && assets[file];
  const mirrored = sprite && (event.kind === 'solar-diamond-out' ||
    (event.waning && ['solar-partial','lunar-partial','lunar-penumbral'].includes(event.kind)));
  const eclipse = sprite
    ? `<g data-city-celestial="eclipse" transform="translate(92 53)" aria-hidden="true"><image x="-18" y="-18" width="36" height="36"${mirrored ? ' transform="scale(-1 1)"' : ''} href="${sprite}"/></g>`
    : '';
  const twilight = selection.mode==='legacy' && (key === 'clear-dawn' || key === 'clear-dusk');
  const sky = eclipse || (scene === 'dust' || twilight ? '' : citySky(weather, kind, phase, assets, illumination));
  const attributes = event && Object.hasOwn(cityEclipseFiles, event.kind)
    ? ` data-eclipse="${event.kind}" data-eclipse-mode="${event.preview ? 'preview' : 'auto'}"`
    : '';
  const actual=track?.samples?.length&&!event?.preview?track:null;
  const stars = cityStars(weather,kind,scene,selection.mode==='layered'&&selection.time==='night'?'clear-night':key,options,event,actual);
  const meteor = stars && !event?.preview && (!actual||actual.samples[0].sun.alt<=-18) ? cityMeteor(date) : '';
  const celestial=actual?trackedSky(actual,options,assets,kind,scene,eclipse,event):orbit(sky,92,53,32,274,108,76);
  const layered=composeLayeredCity({selection,assets,weather,options,date,stars,meteor,celestial,foreground:cityWeatherMotion(weather,kind,scene,options,assets,!!eclipse,true),shade});
  const legacy=layered===null?`<image width="440" height="248" preserveAspectRatio="xMidYMid meet" href="${assets[key]}" clip-path="url(#city-scene-clip)"/>${shade}${stars}${meteor}${celestial}${cityWeatherMotion(weather,kind,scene,options,assets,!!eclipse,true)}${renderLayerClouds({cloudCount:selection.cloudCount},weather,options,assets,date)}`:'';
  return `<svg x="20" y="60" width="440" height="248" viewBox="0 0 440 248" data-style="city" data-background="${key??selection.sky}"${attributes} data-city-renderer="${selection.mode}"><defs><clipPath id="city-scene-clip"><rect width="440" height="248" rx="6"/></clipPath></defs><g clip-path="url(#city-scene-clip)">${layered??legacy}</g></svg>`;
}
