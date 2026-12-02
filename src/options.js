import {eclipseModes} from './astronomy.js';
export class InputError extends Error {}
const allowed = new Set(['region','lat','lon','name','showName','lang','unit','theme','animated','images','style','scene','eclipse','layout','days','hours','dailyStyle','dailyMode','hourStyle','rainDisplay','bannerOutside','summary','titleStyle','titleColor','titleSize','titleAlign','showTitle','markerStyle','markerColor','markerSize','solarEvents','sections','motion','bg','fg','accent']);
const tracking=new Set(['utm_source','utm_medium','utm_campaign','utm_content','utm_term','utm_id','fbclid','gclid','msclkid']);
export function parseOptions(params,lookup=null) {
  for (const key of params.keys()) {
    if (tracking.has(key)) continue;
    if (!allowed.has(key) || params.getAll(key).length !== 1) throw new InputError('Invalid or repeated parameter: ' + key);
  }
  const coord = (key, limit) => {
    const raw = params.get(key);
    if (raw === null || !/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(raw) || !Number.isFinite(Number(raw)) || Math.abs(Number(raw)) > limit) throw new InputError('Invalid ' + key);
    return Number(Number(raw).toFixed(3));
  };
  const choice = (key, values, fallback) => {
    const value = params.get(key) ?? fallback;
    if (!values.includes(value)) throw new InputError('Invalid ' + key);
    return value;
  };
  const lang=choice('lang',['en','ko','ja'],'en');
  let region=null;
  if(params.has('region')){
    if(params.has('lat')||params.has('lon')||!/^\d{10}$/.test(params.get('region')))throw new InputError('Invalid region or conflicting coordinates');
    region=lookup?.(params.get('region'));
    if(!region)throw new InputError('Unknown region');
  }
  const lat=region?Number(region.lat.toFixed(3)):coord('lat',90),lon=region?Number(region.lon.toFixed(3)):coord('lon',180);
  const fallback={en:'Selected region',ko:'선택한 지역',ja:'選択した地域'}[lang];
  const name=(params.get('name')??region?.name??fallback).trim().normalize('NFC');
  if (!name || [...name].length > 48 || /[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069\ufffe\uffff]/u.test(name)) throw new InputError('Invalid name (1–48 characters)');
  const layout=choice('layout',['compact','standard','extended'],'standard');
  const defaults={compact:['0','0','details'],standard:['2','6','details,daily,metrics,hourly'],extended:['2','24','details,daily,metrics,hourly']}[layout];
  const list=(key,values,fallback)=>{const raw=params.get(key)??fallback;if(raw==='none')return [];const items=raw.split(',');if(items.some(v=>!values.includes(v))||new Set(items).size!==items.length)throw new InputError('Invalid '+key);return items;};
  const color=(key,fallback)=>{const v=params.get(key)??fallback;if(!/^#[0-9a-fA-F]{6}$/.test(v))throw new InputError('Invalid '+key);return v.toUpperCase();};
  const dailyStyle=choice('dailyStyle',['summary','cards','horizon','range','flow'],'summary'),dailyMode=choice('dailyMode',['daily','split','am','pm'],'daily'),hourStyle=choice('hourStyle',['default','cards','flow'],'default'),rainDisplay=choice('rainDisplay',['auto','always','never'],'auto');
  const requestedDays=Number(choice('days',['0','2','3','4','5','7'],defaults[0]));
  const days=dailyStyle==='summary'?Math.min(2,requestedDays):Math.min(5,requestedDays),hours=Number(choice('hours',['0','4','5','6','12','24'],defaults[1]));
  const defaultSections=new Set(defaults[2].split(','));
  if(params.has('days')){if(days)defaultSections.add('daily');else defaultSections.delete('daily');}
  if(params.has('hours')){if(hours)defaultSections.add('hourly');else defaultSections.delete('hourly');}
  const style=choice('style',['classic','pixel','city'],'city');
  return {lat,lon,name,...(choice('showName',['true','false'],'true')==='false'?{showName:false}:{}),...(region?{kmaGrid:{nx:region.nx,ny:region.ny}}:{}),layout,days,hours,dailyStyle,dailyMode,hourStyle,rainDisplay,...(params.has('titleColor')?{titleColor:color('titleColor','#182435')}:{}),...(params.has('markerColor')?{markerColor:color('markerColor','#182435')}:{}),titleSize:Number(choice('titleSize',['12','14','16','18'],'14')),titleAlign:choice('titleAlign',['left','center','right'],'left'),showTitle:choice('showTitle',['true','false'],'true')==='true',markerStyle:choice('markerStyle',['auto','custom','aurora','rgb','none'],'auto'),markerSize:Number(choice('markerSize',['12','16','20'],'16')),solarEvents:choice('solarEvents',['true','false'],'true')==='true',...(params.has('titleStyle')?{titleStyle:choice('titleStyle',['modern','outline','solid','aurora','auroraBadge','rgb','signature','watercolor'],'modern')}:{}),...(params.has('summary')?{summary:choice('summary',['true','false'],'true')==='true'}:{}),...(params.has('bannerOutside')?{bannerOutside:list('bannerOutside',['name','weather','metrics'],'none')}:{}),sections:list('sections',['details','daily','metrics','hourly'],[...defaultSections].join(',')),motion:list('motion',['celestial','clouds','precipitation','atmosphere'],'celestial,clouds,precipitation,atmosphere'),bg:color('bg','#FFFFFF'),fg:color('fg','#182435'),accent:color('accent','#2763B8'),lang,unit:choice('unit',['c','f'],'c'),theme:choice('theme',['light','dark','auto','custom'],'auto'),animated:choice('animated',['true','false'],'true')==='true',images:choice('images',['true','false'],'true')==='true',style:style==='pixel'?'city':style,scene:choice('scene',['auto','dust'],'auto'),eclipse:choice('eclipse',eclipseModes,'auto')};
}
