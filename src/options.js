import {eclipseModes} from './astronomy.js';
export class InputError extends Error {}
const allowed = new Set(['lat','lon','name','lang','unit','theme','animated','style','scene','eclipse']);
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
  return {lat,lon,name,lang:choice('lang',['en','ko','ja'],'en'),unit:choice('unit',['c','f'],'c'),theme:choice('theme',['light','dark','auto'],'auto'),animated:choice('animated',['true','false'],'true')==='true',style:choice('style',['classic','pixel'],'classic'),scene:choice('scene',['auto','dust'],'auto'),eclipse:choice('eclipse',eclipseModes,'auto')};
}
