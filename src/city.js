// Filenames match the exported pack. Clear day is the original reference image.
export const cityFiles = Object.freeze({
  'clear-day': '00_clear-day.webp',
  'clear-night': '01_clear-night.webp',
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

export function cityBackgrounds(weather, kind, scene) {
  const time = weather.day === false ? 'night' : 'day';
  const fallback = 'clear-' + time;
  const cloudy = 'overcast-' + time;
  if (scene === 'dust') return ['dust', cloudy, fallback];
  if (kind === 0) return [fallback];
  if (kind === 1 && time === 'day') return ['partly-cloudy-day', cloudy, fallback];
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

function citySky(weather, kind, phase, assets) {
  if (weather.day !== false) {
    if (kind !== 0 && kind !== 1) return '';
    return '<g data-city-celestial="sun" transform="translate(92 53)" aria-hidden="true"><defs><radialGradient id="city-sun-halo"><stop stop-color="#FFF1B6" stop-opacity=".7"/><stop offset="1" stop-color="#FFF1B6" stop-opacity="0"/></radialGradient><radialGradient id="city-sun-disc" cx=".42" cy=".38" r=".66"><stop stop-color="#FFFDF0"/><stop offset=".72" stop-color="#FFF3BC"/><stop offset="1" stop-color="#FFD986"/></radialGradient></defs><circle r="27" fill="url(#city-sun-halo)"/><circle r="12" fill="url(#city-sun-disc)"/></g>';
  }
  if (kind !== 0) return '';
  const phaseName = cityMoonPhase(phase);
  if (!phaseName) return '';
  if (phaseName === 'new') return '<g data-city-celestial="moon" data-moon-phase="new" aria-hidden="true"/>';
  const sprite = assets['moon-' + phaseName];
  if (sprite) {
    return `<g data-city-celestial="moon" data-moon-phase="${phaseName}" transform="translate(92 53)" aria-hidden="true"><image x="-18" y="-18" width="36" height="36" href="${sprite}"/></g>`;
  }

  const index = moonNames.indexOf(phaseName);
  const stage = Math.min(index, 8 - index);
  const full = 'M0 -14 A14 14 0 0 1 0 14 A14 14 0 0 1 0 -14 Z';
  const illuminated = [
    '', 'M0 -14 A14 14 0 0 1 0 14 A9 14 0 0 0 0 -14 Z',
    'M0 -14 A14 14 0 0 1 0 14 Z',
    'M0 -14 A14 14 0 0 1 0 14 A9 14 0 0 1 0 -14 Z', full
  ][stage];
  const transform = index > 4 ? ' transform="scale(-1 1)"' : '';
  return `<g data-city-celestial="moon" data-moon-phase="${phaseName}" transform="translate(92 53)" aria-hidden="true"><defs><clipPath id="city-moon-lit"><path d="${illuminated}"${transform}/></clipPath><radialGradient id="city-moon-disc" cx=".34" cy=".30" r=".78"><stop stop-color="#FFFCED"/><stop offset="1" stop-color="#D9E1EF"/></radialGradient></defs><g clip-path="url(#city-moon-lit)"><circle r="14" fill="url(#city-moon-disc)"/><g fill="#8798B4" opacity=".25"><ellipse cx="-5" cy="-4" rx="5" ry="3"/><ellipse cx="4" cy="3" rx="4" ry="3"/><circle cx="-3" cy="7" r="2.4"/><circle cx="7" cy="-5" r="1.7"/></g></g></g>`;
}

export function renderCityScene(weather, kind, scene, assets, phase, event) {
  const key = cityBackgrounds(weather, kind, scene).find(candidate => assets[candidate]);
  if (!key) return '';
  const file = cityEclipseFile(weather, kind, scene, event);
  const sprite = file && assets[file];
  const mirrored = sprite && (event.kind === 'solar-diamond-out' ||
    (event.waning && ['solar-partial','lunar-partial','lunar-penumbral'].includes(event.kind)));
  const eclipse = sprite
    ? `<g data-city-celestial="eclipse" transform="translate(92 53)" aria-hidden="true"><image x="-18" y="-18" width="36" height="36"${mirrored ? ' transform="scale(-1 1)"' : ''} href="${sprite}"/></g>`
    : '';
  const sky = eclipse || (scene === 'dust' ? '' : citySky(weather, kind, phase, assets));
  const attributes = event && Object.hasOwn(cityEclipseFiles, event.kind)
    ? ` data-eclipse="${event.kind}" data-eclipse-mode="${event.preview ? 'preview' : 'auto'}"`
    : '';
  return `<svg x="20" y="60" width="440" height="248" viewBox="0 0 440 248" data-style="city" data-background="${key}"${attributes}><defs><clipPath id="city-scene-clip"><rect width="440" height="248" rx="6"/></clipPath></defs><image width="440" height="248" preserveAspectRatio="xMidYMid meet" href="${assets[key]}" clip-path="url(#city-scene-clip)"/>${sky}</svg>`;
}
