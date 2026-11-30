import {pageTranslations} from "./translations.js?v=5";

const scenePairs = [
  ["sunny", "night"], ["partly", "partly-night"], ["mostly", "mostly-night"],
  ["showers", "showers-night"], ["snow", "snow-night"], ["fog", "fog-night"]
];
const nightScenes = new Set(scenePairs.map(([,night]) => night));
const scenePairByName = new Map(scenePairs.flatMap((pair) => pair.map((scene) => [scene,pair])));
const conditions = {
  partly:["구름 조금","Partly cloudy","晴れ時々くもり"],
  sunny:["맑음","Clear","晴れ"],
  night:["맑음","Clear","晴れ"],
  "partly-night":["구름 조금","Partly cloudy","晴れ時々くもり"],
  mostly:["구름 많음","Mostly cloudy","くもり時々晴れ"],
  "mostly-night":["구름 많음","Mostly cloudy","くもり時々晴れ"],
  cloudy:["흐림","Cloudy","くもり"],
  showers:["흐리고 한때 비","Cloudy with showers","くもり一時雨"],
  "showers-night":["흐리고 한때 비","Cloudy with showers","くもり一時雨"],
  rain:["비","Rain","雨"],
  snow:["눈","Snow","雪"],
  "snow-night":["눈","Snow","雪"],
  sleet:["어는 비","Freezing rain","着氷性の雨"],
  fog:["안개","Fog","霧"],
  "fog-night":["안개","Fog","霧"],
  thunder:["번개","Thunderstorm","雷雨"],
  dust:["황사","Dust","黄砂"]
};
const backgrounds = {
  mostly:"cloudy", "partly-night":"night", "mostly-night":"night",
  showers:"rain", "showers-night":"night", sleet:"snow",
  fog:"cloudy", "fog-night":"night", thunder:"rain", dust:"cloudy"
};
const localeIndex = {ko:0, en:1, ja:2};
const forecastTimeFormat = {
  ko:new Intl.DateTimeFormat("ko-KR", {hour:"numeric", hourCycle:"h23", timeZone:"UTC"}),
  en:new Intl.DateTimeFormat("en-US", {hour:"numeric", hour12:true, timeZone:"UTC"}),
  ja:new Intl.DateTimeFormat("ja-JP", {hour:"numeric", hourCycle:"h23", timeZone:"UTC"})
};
const forecastDateFormat = new Intl.DateTimeFormat("en-US", {month:"short", day:"numeric", timeZone:"UTC"});
const wetScenes = new Set(["rain", "showers", "snow", "sleet", "thunder"]);

function forecastLabel(time, lang, dayChanged, startsTomorrow) {
  // Keep the forecast location's clock regardless of the browser's time zone.
  const date = new Date(time + "Z");
  if(startsTomorrow)return pageTranslations.tomorrow[localeIndex[lang]];
  if (!dayChanged) return lang==='ko'?date.getUTCHours()+'시':lang==='ja'?date.getUTCHours()+'時':forecastTimeFormat[lang].format(date);
  return lang === "en" ? forecastDateFormat.format(date) : `${date.getUTCMonth() + 1}/${date.getUTCDate()}`;
}

function pm10Grade(value) {
  if (!Number.isFinite(value) || value < 0) return null;
  const rounded = Math.round(value);
  if (rounded <= 30) return "airGood";
  if (rounded <= 80) return "airFair";
  if (rounded <= 150) return "airPoor";
  return "airVeryPoor";
}

function xmlEscape(value) {
  return String(value).replace(/[&<>"']/g, (ch) => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&apos;"}[ch]));
}

function weatherIcon(condition) {
  if (!conditions[condition]) return "";
  const icon = condition === "snow-night" ? "snow" : condition;
  return `<img class="weather-icon" src="assets/weather/${icon}.png" width="192" height="192" alt="">`;
}

function sceneByDay(scene, day) {
  return scenePairByName.get(scene)?.[day === false ? 1 : 0] ?? scene;
}

function weatherScene(code, day) {
  if (code === 0) return sceneByDay("sunny",day);
  if (code === 1) return sceneByDay("partly",day);
  if (code === 2) return sceneByDay("mostly",day);
  if (code === 3) return "cloudy";
  if (code === 45 || code === 48) return sceneByDay("fog",day);
  if ([71,73,75,77,85,86].includes(code)) return sceneByDay("snow",day);
  if ([80,81,82].includes(code)) return sceneByDay("showers",day);
  if ([95,96,99].includes(code)) return "thunder";
  if ([56,57,66,67].includes(code)) return "sleet";
  if ([51,53,55,61,63,65].includes(code)) return "rain";
  return null;
}

const cityArtwork = "https://raw.githubusercontent.com/JSeong2024/ONEUL-WEATHER/main/assets/city/";
function renderEffects(condition, motion, weather) {
  const effects = [];
  const daytimeScene = sceneByDay(condition,true);
  const night=weather.day===false;
  if (motion.includes("celestial") && ["sunny","partly","mostly"].includes(daytimeScene)) {
    const cycle=29.530588*86400000;
    const elapsed=Date.now()-Date.parse("2000-01-06T18:14:00Z");
    const phase=Math.round(((elapsed%cycle+cycle)%cycle)/cycle*8)%8;
    const moons=[null,"waxing-crescent","first-quarter","waxing-gibbous","full","waning-gibbous","last-quarter","waning-crescent"];
    const src=night?(moons[phase]?cityArtwork+"celestial/"+moons[phase]+".webp":null):"assets/weather/sunny.png";
    if(src)effects.push(`<div class="scene-celestial"><img src="${src}" alt=""></div>`);
  }
  if (motion.includes("clouds") && ["partly","mostly","cloudy"].includes(daytimeScene)) {
    const period=night?"night":"day";
    effects.push(`<div class="scene-cloud"><img src="${cityArtwork}effects/cloud-soft-${period}.webp" alt=""></div><div class="scene-cloud scene-cloud-wispy"><img src="${cityArtwork}effects/cloud-wispy-${period}.webp" alt=""></div>`);
  }
  if (motion.includes("precipitation") && ["rain","snow","showers","sleet","thunder"].includes(daytimeScene)) {
    const snow = daytimeScene === "snow" || daytimeScene === "sleet";
    const particles = Array.from({length:24}, (_, i) => {
      const x = (i * 127) % 480;
      const y = (i * 47) % 90;
      return snow ? `<circle cx="${x}" cy="${y}" r="${1 + i % 3 * .45}"/>` : `<path d="M${x} ${y}l-4 11"/>`;
    }).join("");
    effects.push(`<svg class="scene-precip ${snow ? "scene-snow" : "scene-rain"}" viewBox="0 0 480 450" aria-hidden="true">${Array.from({length:5}, (_, row) => `<g transform="translate(0 ${row * 90})">${particles}</g>`).join("")}</svg>`);
    if (condition === "thunder") effects.push(`<img class="scene-lightning" src="${cityArtwork}effects/lightning.webp" alt="">`);
  }
  if (motion.includes("atmosphere") && ["fog","dust"].includes(daytimeScene)) {
    effects.push(condition==="dust"?'<div class="scene-atmosphere scene-dust"></div>':`<img class="scene-atmosphere" src="${cityArtwork}effects/fog-ribbon.webp" alt="">`);
  }
  return effects.join("");
}

export function renderWeatherPreview({weather, name, lang, style, settings}) {
  const [today, tomorrowForecast] = weather.days;
  const scene = weatherScene(weather.code, weather.day);
  const tomorrow = tomorrowForecast && {
    ...tomorrowForecast,
    condition: weatherScene(tomorrowForecast.code, true)
  };
  const locale = localeIndex[lang];
  const label = (key) => pageTranslations[key][locale];
  const conditionLabel = (scene) => conditions[scene]?.[locale] ?? "—";
  const format = (n, unit = "", decimals = 0) => Number.isFinite(n) ? n.toFixed(decimals) + unit : "—";
  const degrees = (n) => format(n,"°");
  const rain = (n) => format(n,"%");
  const dust = (n) => format(n," µg/m³");
  const source = weather.air ? "Open-Meteo · CAMS" : "Open-Meteo";
  const stamp = weather.time ? ` · ${xmlEscape(weather.time.replace("T", " "))}` : "";
  const temperature = format(weather.temperature, "", 1);
  const city = style === "city" && settings.images;
  const background = scene ? (backgrounds[scene] || scene) : null;

  const airGrade = pm10Grade(weather.air?.pm10);
  const metrics = [
    [label("wind"),format(weather.wind," m/s",1)], [label("direction"),degrees(weather.direction)], [label("uv"),format(weather.uv,"",1)],
    [label("pm25"),dust(weather.air?.pm25)],
    [label("sunrise"),weather.sunrise ?? "—"],
    [label("sunset"),weather.sunset ?? "—"]
  ];
  const section = (key, body) => `<section class="weather-section" data-section="${key}"><h3>${label(key)}</h3>${body}</section>`;
  const list = (items) => `<dl>${items.map(([key,value]) => `<div><dt>${key}</dt><dd>${xmlEscape(value)}</dd></div>`).join("")}</dl>`;
  const tomorrowCondition = conditionLabel(tomorrow?.condition);
  const daily = tomorrow ? `
    <section class="weather-section weather-tomorrow" data-section="daily">
      <h3>${label("tomorrow")}</h3>
      <span class="tomorrow-condition">${weatherIcon(tomorrow.condition)}<span>${tomorrowCondition}</span></span>
      <dl>
        <div><dt>${label("low")}</dt><dd class="tomorrow-low">${degrees(tomorrow.low)}</dd></div>
        <div><dt>${label("high")}</dt><dd class="tomorrow-high">${degrees(tomorrow.high)}</dd></div>
        <div><dt>${label("rainShort")}</dt><dd>${rain(tomorrow.rain)}</dd></div>
      </dl>
    </section>` : section("tomorrow", "<p>—</p>");
  const compact = settings.hours === "compact";
  const hourCount = compact ? (city ? 5 : 4) : settings.hours;
  const visibleHours = weather.hours.slice(0, hourCount).map((hour) => ({
    ...hour,
    condition: weatherScene(hour.code, hour.day)
  }));
  const showHourlyRain = visibleHours.some((hour) => hour.rain > 0 || wetScenes.has(sceneByDay(hour.condition,true)));
  const forecastDate = today?.date ?? weather.time?.slice(0, 10);
  const hourly = visibleHours.map((hour,index) => {
    const date = hour.time.slice(0,10);
    const previousDate = visibleHours[index - 1]?.time.slice(0,10) ?? forecastDate;
    const dayChanged = Boolean(previousDate && date !== previousDate);
    const futureDay = Boolean(forecastDate && date > forecastDate);
    return `
      <li class="${futureDay ? "hour-future" : ""}${dayChanged ? " hour-day-start" : ""}">
        <time datetime="${xmlEscape(hour.time)}" title="${xmlEscape(hour.time.replace("T"," "))}">${forecastLabel(hour.time,lang,dayChanged,dayChanged&&date===tomorrowForecast?.date)}</time>
        <span class="hour-icon" role="img" aria-label="${conditionLabel(hour.condition)}">${weatherIcon(hour.condition)}</span>
        <strong>${degrees(hour.temperature)}</strong>${showHourlyRain ? `<small aria-label="${label("rainShort")} ${rain(hour.rain)}">${rain(hour.rain)}</small>` : ""}
      </li>`;
  }).join("");
  const hourlyColumns = compact ? ` weather-hours-${hourCount}` : "";
  const current = `
    <section class="weather-current ${city ? "weather-city" : "weather-simple"} ${nightScenes.has(scene) ? "weather-night" : ""}">
      ${city && background ? `<img class="weather-backdrop" src="assets/city/${background}.webp" width="880" height="495" alt="">` : ""}
      <div class="weather-effects" aria-hidden="true">${settings.images && settings.animated ? renderEffects(scene,settings.motion,weather) : ""}</div>
      ${settings.name ? `<h3 class="weather-place" title="${xmlEscape(name)}">${xmlEscape(name)}</h3>` : ""}
      <div class="weather-card-info">
        <div class="weather-reading">${weatherIcon(scene)}
          <div>
            <p class="weather-temp${temperature.length > 4 ? " weather-temp-long" : ""}">${temperature}<span>°C</span></p>
            <p class="weather-condition">${conditionLabel(scene)}</p>
            ${settings.details ? `<p class="weather-detail-line"><span>${label("feels")} ${format(weather.apparent,"°C",1)}</span><span>${label("humidity")} ${rain(weather.humidity)}</span></p>` : ""}
          </div>
        </div>
        <dl class="weather-summary">
          <div><dt class="weather-high">${label("high")}</dt><dd>${degrees(today?.high)}</dd></div>
          <div><dt class="weather-low">${label("low")}</dt><dd>${degrees(today?.low)}</dd></div>
          <div><dt>${label("rainShort")}</dt><dd>${rain(today?.rain)}</dd></div>
          <div><dt>${label("pm10")}</dt><dd${airGrade ? ` title="${label("pm10GradeNote")}"` : ""}>${airGrade ? `${label(airGrade)} <small>${dust(weather.air?.pm10)}</small>` : "—"}</dd></div>
        </dl>
      </div>
    </section>`;
  return `${current}
    ${settings.hours ? section("hourly", hourly ? `<ul class="weather-hours${hourlyColumns}">${hourly}</ul>` : "<p>—</p>") : ""}
    ${settings.days ? daily : ""}
    ${settings.metrics ? `<div class="weather-section" data-section="metrics">${list(metrics)}</div>` : ""}
    <p class="weather-source">${source}${stamp}</p>`;
}
