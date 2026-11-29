// Filenames match the exported pack. Clear day is the original reference image.
export const cityFiles = Object.freeze({
  'clear-day': '00_clear-day.png',
  'clear-night': '01_clear-night.png',
  'overcast-day': '02_overcast-day.png',
  'overcast-night': '03_overcast-night.png',
  'rain-day': '04_rain-day.png',
  'rain-night': '05_rain-night.png',
  'snow-day': '06_snow-day.png',
  'snow-night': '07_snow-night.png',
  fog: '08_fog.png',
  dust: '09_dust.png',
  'partly-cloudy-day': '10_partly-cloudy-day.png'
});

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
