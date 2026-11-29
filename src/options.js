import {eclipseModes} from './astronomy.js';
export class InputError extends Error {}
const allowed = new Set(['lat','lon','name','lang','unit','theme','animated','style','scene','eclipse','layout','days','hours','sections','motion','bg','fg','accent']);
export function parseOptions(params) {
  for (const key of params.keys()) {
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
  const lat = coord('lat',90), lon = coord('lon',180);
  const name = (params.get('name') ?? `${lat.toFixed(3)}, ${lon.toFixed(3)}`).trim().normalize('NFC');
  if (!name || [...name].length > 48 || /[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069\ufffe\uffff]/u.test(name)) throw new InputError('Invalid name (1–48 characters)');
  const layout=choice('layout',['compact','standard','extended'],'standard');
  const defaults={compact:['0','0','details'],standard:['3','6','details,daily,metrics,hourly'],extended:['7','24','details,daily,metrics,hourly']}[layout];
  const list=(key,values,fallback)=>{const raw=params.get(key)??fallback;if(raw==='none')return [];const items=raw.split(',');if(items.some(v=>!values.includes(v))||new Set(items).size!==items.length)throw new InputError('Invalid '+key);return items;};
  const color=(key,fallback)=>{const v=params.get(key)??fallback;if(!/^#[0-9a-fA-F]{6}$/.test(v))throw new InputError('Invalid '+key);return v.toUpperCase();};
  const days=Number(choice('days',['0','3','5','7'],defaults[0])),hours=Number(choice('hours',['0','6','12','24'],defaults[1]));
  const defaultSections=new Set(defaults[2].split(','));
  if(params.has('days')){if(days)defaultSections.add('daily');else defaultSections.delete('daily');}
  if(params.has('hours')){if(hours)defaultSections.add('hourly');else defaultSections.delete('hourly');}
  return {lat,lon,name,layout,days,hours,sections:list('sections',['details','daily','metrics','hourly'],[...defaultSections].join(',')),motion:list('motion',['celestial','clouds','precipitation','atmosphere'],'celestial,clouds,precipitation,atmosphere'),bg:color('bg','#FFFFFF'),fg:color('fg','#182435'),accent:color('accent','#2763B8'),lang:choice('lang',['en','ko','ja'],'en'),unit:choice('unit',['c','f'],'c'),theme:choice('theme',['light','dark','auto','custom'],'auto'),animated:choice('animated',['true','false'],'true')==='true',style:choice('style',['classic','pixel','city'],'classic'),scene:choice('scene',['auto','dust'],'auto'),eclipse:choice('eclipse',eclipseModes,'auto')};
}
