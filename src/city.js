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

export function renderCityScene(weather, kind, scene, assets) {
  const key = cityBackgrounds(weather, kind, scene).find(candidate => assets[candidate]);
  if (!key) return '';
  return `<svg x="20" y="60" width="440" height="248" viewBox="0 0 440 248" data-style="city" data-background="${key}"><defs><clipPath id="city-scene-clip"><rect width="440" height="248" rx="6"/></clipPath></defs><image width="440" height="248" preserveAspectRatio="xMidYMid meet" href="${assets[key]}" clip-path="url(#city-scene-clip)"/></svg>`;
}
