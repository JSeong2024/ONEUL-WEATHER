import {pageTranslations} from "./translations.js";

"use strict";

const samples = {
  partly: {temp:7.6, high:9, low:-1, rain:10, pm:19},
  sunny: {temp:24.2, high:26, low:15, rain:0, pm:12},
  night: {temp:8.2, high:16, low:7, rain:0, pm:14},
  "partly-night": {temp:3.4, high:9, low:-1, rain:10, pm:19},
  mostly: {temp:14.0, high:17, low:8, rain:20, pm:27},
  "mostly-night": {temp:9.2, high:17, low:8, rain:20, pm:27},
  showers: {temp:18.0, high:21, low:13, rain:65, pm:17},
  "showers-night": {temp:14.4, high:21, low:13, rain:65, pm:17},
  sleet: {temp:0.8, high:3, low:-2, rain:85, pm:16},
  "fog-night": {temp:3.2, high:12, low:3, rain:10, pm:28},
  cloudy: {temp:16.5, high:19, low:12, rain:30, pm:36},
  rain: {temp:12.7, high:15, low:9, rain:95, pm:22},
  snow: {temp:-3.6, high:0, low:-6, rain:90, pm:18},
  "snow-night": {temp:-7.4, high:-3, low:-10, rain:85, pm:24},
  fog: {temp:5.4, high:12, low:3, rain:10, pm:28},
  thunder: {temp:19.5, high:23, low:16, rain:95, pm:18},
  dust: {temp:17, high:19, low:11, rain:0, pm:180}
};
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
  sleet:["눈비","Rain and snow","みぞれ"],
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

function forecastLabel(time, lang, dayChanged) {
  // Keep the forecast location's clock regardless of the browser's time zone.
  const date = new Date(time + "Z");
  if (!dayChanged) return forecastTimeFormat[lang].format(date);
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
  if ([51,53,55,56,57,61,63,65,66,67].includes(code)) return "rain";
  return null;
}

function sampleWeather(condition) {
  const data = samples[condition];
  const startHour = nightScenes.has(condition) ? 21 : 9;
  const tomorrowRain = Math.max(0,data.rain - 15);
  const sampleStart = Date.UTC(2026, 10, 30, startHour);
  const timestamp = (offset) => new Date(sampleStart + offset * 3_600_000).toISOString().slice(0,16);
  const forecast = Array.from({length:47 - startHour}, (_, index) => {
    const time = timestamp(index + 1);
    const offsetHour = startHour + index + 1;
    const hour = offsetHour % 24;
    const tomorrow = offsetHour >= 24;
    const night = hour < 7 || hour >= 18;
    const showeryMorning = sceneByDay(condition,true) === "showers" && tomorrow && hour < 12;
    const scene = showeryMorning ? "cloudy" : sceneByDay(condition,!night);
    return {
      time, condition:scene,
      temp:data.temp + Math.sin(index / 5) * 3,
      rain:showeryMorning ? 0 : Math.max(0, (tomorrow ? tomorrowRain : data.rain) - (index % 4) * 5)
    };
  });
  return {
    ...data, condition, hours:forecast.slice(0,24), time:timestamp(0), feels:data.temp - 1.8, humidity:condition.startsWith("snow") ? 86 : 63,
    wind:2.6, direction:270, uv:nightScenes.has(condition) ? 0 : 3.2, pm25:Math.round(data.pm * .55),
    sunrise:"07:24", sunset:"17:15",
    days:[
      {...data,condition:sceneByDay(condition,true)},
      {high:data.high + 2,low:data.low + 1,rain:tomorrowRain,condition:sceneByDay(condition,true),
        wetPeriod:tomorrowWetPeriod(forecast,timestamp(24 - startHour).slice(0,10))}
    ]
  };
}

function tomorrowWetPeriod(hours, date) {
  const periods = [[], []];
  for (const {time, condition} of hours) {
    if (time.slice(0,10) !== date) continue;
    periods[Number(time.slice(11,13)) < 12 ? 0 : 1].push(condition);
  }
  if (periods.some((period) => period.length < 12 || period.includes(null))) return null;

  const wet = periods.map((period) => new Set(period.map((scene) => sceneByDay(scene,true))
    .filter((scene) => wetScenes.has(scene)).map((scene) => scene === "showers" ? "rain" : scene)));
  if (wet[0].size === 1 && wet[1].size === 0) return {label:"rainMorning", scene:[...wet[0]][0]};
  if (wet[0].size === 0 && wet[1].size === 1) return {label:"rainAfternoon", scene:[...wet[1]][0]};
  return null;
}

const skyBodies = {
  sunny:'<circle cx="20" cy="20" r="11" fill="#ffe682"/><circle cx="20" cy="20" r="15" fill="#ffe682" opacity=".24"/>',
  night:'<path fill="#f9e7ad" d="M30 25A13 13 0 0 1 17 8a13 13 0 1 0 13 17Z"/>'
};

function renderEffects(condition, motion) {
  const effects = [];
  const daytimeScene = sceneByDay(condition,true);
  if (motion.includes("celestial") && ["sunny","partly","mostly"].includes(daytimeScene)) {
    effects.push(`<div class="scene-celestial"><svg viewBox="0 0 40 40">${skyBodies[nightScenes.has(condition) ? "night" : "sunny"]}</svg></div>`);
  }
  if (motion.includes("clouds") && ["partly","mostly","cloudy"].includes(daytimeScene)) {
    effects.push(`<div class="scene-cloud"><svg viewBox="0 0 110 45" fill="#f6fbff"><path d="M15 35C-1 32 6 16 26 18c7-14 31-14 39 2 15-4 28 1 31 9 13 1 13 7 0 9-18 4-63 4-81-3Z"/></svg></div>`);
  }
  if (motion.includes("precipitation") && ["rain","snow","showers","sleet","thunder"].includes(daytimeScene)) {
    const snow = daytimeScene === "snow" || daytimeScene === "sleet";
    const particles = Array.from({length:24}, (_, i) => {
      const x = (i * 127) % 480;
      const y = (i * 47) % 90;
      return snow ? `<circle cx="${x}" cy="${y}" r="${1 + i % 3 * .45}"/>` : `<path d="M${x} ${y}l-4 11"/>`;
    }).join("");
    effects.push(`<svg class="scene-precip ${snow ? "scene-snow" : "scene-rain"}" viewBox="0 0 480 450" aria-hidden="true">${Array.from({length:5}, (_, row) => `<g transform="translate(0 ${row * 90})">${particles}</g>`).join("")}</svg>`);
    if (condition === "thunder") effects.push('<div class="scene-lightning"></div>');
  }
  if (motion.includes("atmosphere") && ["fog","dust"].includes(daytimeScene)) {
    effects.push(`<div class="scene-atmosphere ${condition === "dust" ? "scene-dust" : ""}"></div>`);
  }
  return effects.join("");
}

function renderWeatherWidget({data, name, lang, style, settings, live}) {
  const locale = localeIndex[lang];
  const label = (key) => pageTranslations[key][locale];
  const conditionLabel = (scene) => conditions[scene]?.[locale] ?? "—";
  const format = (n, unit = "", decimals = 0) => Number.isFinite(n) ? n.toFixed(decimals) + unit : "—";
  const degrees = (n) => format(n,"°");
  const rain = (n) => format(n,"%");
  const dust = (n) => format(n," µg/m³");
  const source = live ? (data.hasAir ? "Open-Meteo · CAMS" : "Open-Meteo") : label("sampleSource");
  const stamp = live && data.time ? ` · ${xmlEscape(data.time.replace("T"," "))}` : "";
  const scene = data.condition;
  const temperature = format(data.temp,"",1);
  const city = style === "city" && settings.images;
  const background = scene ? (backgrounds[scene] || scene) : null;

  const airGrade = pm10Grade(data.pm);
  const metrics = [
    [label("wind"),format(data.wind," m/s",1)], [label("direction"),degrees(data.direction)], [label("uv"),format(data.uv,"",1)],
    [label("pm25"),dust(data.pm25)],
    [label("sunTimes"),`${data.sunrise ?? "—"} / ${data.sunset ?? "—"}`]
  ];
  const section = (key, body) => `<section class="weather-section" data-section="${key}"><h3>${label(key)}</h3>${body}</section>`;
  const list = (items) => `<dl>${items.map(([key,value]) => `<div><dt>${key}</dt><dd>${xmlEscape(value)}</dd></div>`).join("")}</dl>`;
  const tomorrow = data.days[1];
  const tomorrowCondition = tomorrow?.wetPeriod
    ? label(tomorrow.wetPeriod.label).replace("{weather}", conditionLabel(tomorrow.wetPeriod.scene))
    : conditionLabel(tomorrow?.condition);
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
  const hourCount = compact ? (style === "simple" ? 4 : 5) : settings.hours;
  const visibleHours = data.hours.slice(0,hourCount);
  const showHourlyRain = visibleHours.some((hour) => hour.rain > 0 || wetScenes.has(sceneByDay(hour.condition,true)));
  const today = data.time?.slice(0,10);
  const hourly = visibleHours.map((hour,index) => {
    const date = hour.time.slice(0,10);
    const previousDate = visibleHours[index - 1]?.time.slice(0,10) ?? today;
    const dayChanged = Boolean(previousDate && date !== previousDate);
    const futureDay = Boolean(today && date > today);
    return `
      <li class="${futureDay ? "hour-future" : ""}${dayChanged ? " hour-day-start" : ""}">
        <time datetime="${xmlEscape(hour.time)}" title="${xmlEscape(hour.time.replace("T"," "))}">${forecastLabel(hour.time,lang,dayChanged)}</time>
        <span class="hour-icon" role="img" aria-label="${conditionLabel(hour.condition)}">${weatherIcon(hour.condition)}</span>
        <strong>${degrees(hour.temp)}</strong>${showHourlyRain ? `<small aria-label="${label("rainShort")} ${rain(hour.rain)}">${rain(hour.rain)}</small>` : ""}
      </li>`;
  }).join("");
  const hourlyColumns = compact ? ` weather-hours-${hourCount}` : "";
  const current = `
    <section class="weather-current ${city ? "weather-city" : "weather-simple"} ${nightScenes.has(scene) ? "weather-night" : ""}">
      ${city && background ? `<img class="weather-backdrop" src="assets/city/${background}.webp" width="880" height="495" alt="">` : ""}
      <div class="weather-effects" aria-hidden="true">${settings.images && settings.animated ? renderEffects(scene,settings.motion) : ""}</div>
      ${settings.name ? `<h3 class="weather-place" title="${xmlEscape(name)}">${xmlEscape(name)}</h3>` : ""}
      <div class="weather-card-info">
        <div class="weather-reading">${weatherIcon(scene)}
          <div>
            <p class="weather-temp${temperature.length > 4 ? " weather-temp-long" : ""}">${temperature}<span>°C</span></p>
            <p class="weather-condition">${conditionLabel(scene)}</p>
            ${settings.details ? `<p class="weather-detail-line"><span>${label("feels")} ${format(data.feels,"°C",1)}</span><span>${label("humidity")} ${rain(data.humidity)}</span></p>` : ""}
          </div>
        </div>
        <dl class="weather-summary">
          <div><dt class="weather-high">${label("high")}</dt><dd>${degrees(data.high)}</dd></div>
          <div><dt class="weather-low">${label("low")}</dt><dd>${degrees(data.low)}</dd></div>
          <div><dt>${label("rainShort")}</dt><dd>${rain(data.rain)}</dd></div>
          <div><dt>${label("pm10")}</dt><dd${airGrade ? ` title="${label("pm10GradeNote")}"` : ""}>${airGrade ? `${label(airGrade)} <small>${dust(data.pm)}</small>` : "—"}</dd></div>
        </dl>
      </div>
    </section>`;
  return `${current}
    ${settings.hours ? section("hourly", hourly ? `<ul class="weather-hours${hourlyColumns}">${hourly}</ul>` : "<p>—</p>") : ""}
    ${settings.days ? daily : ""}
    ${settings.metrics ? section("metrics",list(metrics)) : ""}
    <p class="weather-source">${source}${stamp}</p>`;
}

async function readMeteo(endpoint, params) {
  const url = new URL(endpoint);
  url.search = new URLSearchParams(params);
  const response = await fetch(url, {credentials:"omit", signal:AbortSignal.timeout(10_000)});
  if (!response.ok) throw new Error("Weather data unavailable");
  return response.json();
}

const localTimestamp = (value) => typeof value === "string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value);
const localClock = (value) => localTimestamp(value) ? value.slice(11) : undefined;
const daylight = (value) => value === 0 ? false : value === 1 ? true : undefined;

async function readLiveWeather(latitude, longitude) {
  const coordinates = {latitude,longitude,timezone:"auto"};
  const forecast = readMeteo("https://api.open-meteo.com/v1/forecast", {
    ...coordinates, forecast_days:2, wind_speed_unit:"ms",
    current:"temperature_2m,weather_code,is_day,apparent_temperature,relative_humidity_2m,wind_speed_10m,wind_direction_10m,uv_index",
    daily:"weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset",
    hourly:"weather_code,is_day,temperature_2m,precipitation_probability"
  });
  const air = readMeteo("https://air-quality-api.open-meteo.com/v1/air-quality", {...coordinates, current:"pm10,pm2_5"}).catch(() => null);
  const [{current,daily,hourly}, quality] = await Promise.all([forecast,air]);
  if (!Number.isFinite(current?.temperature_2m)) throw new Error("Incomplete weather data");
  const hourlyWeather = (hourly?.time ?? []).flatMap((time,index) => localTimestamp(time) ? [{
    time, condition:weatherScene(hourly.weather_code?.[index],daylight(hourly.is_day?.[index])),
    temp:hourly.temperature_2m?.[index], rain:hourly.precipitation_probability?.[index]
  }] : []);
  const days = (daily?.time ?? []).slice(0,2).map((date,index) => ({
    condition:weatherScene(daily.weather_code?.[index],true),
    high:daily.temperature_2m_max?.[index], low:daily.temperature_2m_min?.[index], rain:daily.precipitation_probability_max?.[index],
    wetPeriod:index === 1 ? tomorrowWetPeriod(hourlyWeather,date) : null
  }));
  const hours = localTimestamp(current.time) ? hourlyWeather.filter(({time}) => time > current.time).slice(0,24) : [];
  const pm = quality?.current?.pm10;
  const pm25 = quality?.current?.pm2_5;
  return {
    condition:weatherScene(current.weather_code,daylight(current.is_day)),
    temp:current.temperature_2m, high:days[0]?.high, low:days[0]?.low, rain:days[0]?.rain,
    feels:current.apparent_temperature, humidity:current.relative_humidity_2m, wind:current.wind_speed_10m,
    direction:current.wind_direction_10m, uv:current.uv_index,
    pm, pm25, hasAir:Number.isFinite(pm) || Number.isFinite(pm25), days, hours,
    sunrise:localClock(daily?.sunrise?.[0]), sunset:localClock(daily?.sunset?.[0]),
    time:localTimestamp(current.time) ? current.time : undefined
  };
}

export {xmlEscape, sampleWeather, renderWeatherWidget, readLiveWeather};
