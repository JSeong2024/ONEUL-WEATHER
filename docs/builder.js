import {defaultPlace, mountLocationPicker, placeName} from "./builder-location.js";
import {widgetURL} from "./location.js";
import {publicEndpoint} from "./service.js";
import {pageTranslations} from "./translations.js";
import {xmlEscape, sampleWeather, renderWeatherWidget, readLiveWeather} from "./widget.js";

const select = (selector) => document.querySelector(selector);
const tabs = [...document.querySelectorAll('[role="tab"]')];
let selectedPlace = defaultPlace;
const locationKey = ({lat, lon}) => `${lat},${lon}`;
const locationPicker = mountLocationPicker({
  t,
  onSelect(place) {
    if (locationKey(place) !== locationKey(selectedPlace)) previewError = false;
    selectedPlace = place;
    updateSelectedPlace();
    updateSettings();
  }
});

function updateSelectedPlace() {
  select("#selected-place").textContent = placeName(selectedPlace, pageLanguage);
}

function openTab(tab) {
  for (const item of tabs) {
    const active = item === tab;
    item.setAttribute("aria-selected", String(active));
    item.tabIndex = active ? 0 : -1;
    document.getElementById(item.getAttribute("aria-controls")).hidden = !active;
  }
  if (tab.id === "tab-basic") locationPicker.resizeMap();
}

for (const [index, tab] of tabs.entries()) {
  tab.addEventListener("click", () => openTab(tab));
  tab.addEventListener("keydown", (event) => {
    const steps = { ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 };
    let next = index;
    if (event.key === "Home") next = 0;
    else if (event.key === "End") next = tabs.length - 1;
    else if (event.key in steps) next = (index + tabs.length + steps[event.key]) % tabs.length;
    else return;
    event.preventDefault();
    openTab(tabs[next]);
    tabs[next].focus();
  });
}

const motionPreference = matchMedia("(prefers-reduced-motion: reduce)");
const bannerNames = ["sunny", "cloudy", "rain", "snow", "dusk", "night"];
const bannerSources = bannerNames.map((name) => `assets/banner-${name}.webp`);
const bannerPreloads = bannerSources.map((source) => {
  const image = new Image();
  image.src = source;
  return image.decode().then(() => true, () => false);
});
const heroCopy = select(".hero-copy");
let currentBanner = 0;
let front = select(".hero-bg.front");
let back = select(".hero-bg.back");
let transitionRunning = false;
let timer;

function replayTitle() {
  heroCopy.classList.remove("intro");
  void heroCopy.offsetWidth;
  heroCopy.classList.add("intro");
}

function scheduleBanner() {
  clearTimeout(timer);
  if (!motionPreference.matches && !document.hidden) timer = setTimeout(nextBanner, 5500);
}

async function nextBanner() {
  if (transitionRunning) return;
  clearTimeout(timer);
  transitionRunning = true;
  const next = (currentBanner + 1) % bannerSources.length;
  try {
    if (!(await bannerPreloads[next])) return;
    back.src = bannerSources[next];
    await back.decode();
    if (!motionPreference.matches) {
      const frames = [{ opacity: 1 }, { opacity: 0 }];
      await front.animate(frames, { duration: 720, easing: "cubic-bezier(.25,.6,.3,1)" }).finished;
    }
    front.classList.replace("front", "back");
    back.classList.replace("back", "front");
    [front, back] = [back, front];
    currentBanner = next;
  } finally {
    transitionRunning = false;
    scheduleBanner();
  }
}

document.addEventListener("visibilitychange", scheduleBanner);
motionPreference.addEventListener("change", scheduleBanner);

const weatherLabels = { ko: "날씨", en: "Weather", ja: "天気" };
const preview = select("#widget-preview");
const scenario = select("#scenario");
const liveOption = scenario.querySelector('option[value="live"]');
const previewStatus = select("#preview-status");
const refresh = select("#refresh");
const cooldownMs = 15_000;
const cooldownKey = "oneul-weather.preview.last-request";
let pending = false;
let lastRequest = 0;
let liveReport;
let manualScenario = scenario.value;
let previewError = false;
let retryTime = 0;
const embedCode = select("#embed-code");
const feedback = select("#feedback");
const styleButtons = [...document.querySelectorAll(".cards button")];
const languageControl = select("#language");
const displayControls = {
  name: select("#show-name"),
  days: select("#days"),
  hours: select("#hours"),
  details: select("#show-details"),
  metrics: select("#show-metrics"),
  images: select("#images"),
  animated: select("#animated")
};
const motionControls = select("#motion-controls");
const motionInputs = [...motionControls.querySelectorAll("input")];
let widgetStyle = "city";

function displaySettings() {
  const {name, days, hours, details, metrics, images, animated} = displayControls;
  animated.disabled = !images.checked;
  motionControls.disabled = !images.checked || !animated.checked;
  for (const button of styleButtons) button.disabled = !images.checked;
  return {
    name:name.checked, days:Number(days.value), hours:hours.value === "compact" ? "compact" : Number(hours.value),
    details:details.checked, metrics:metrics.checked, images:images.checked, animated:animated.checked,
    motion:motionInputs.filter(input => input.checked).map(input => input.value)
  };
}

function getWidget(settings, lang, name) {
  const {lat, lon, region} = selectedPlace;
  const sections = [];
  if (settings.details) sections.push("details");
  if (settings.days) sections.push("daily");
  if (settings.metrics) sections.push("metrics");
  if (settings.hours) sections.push("hourly");
  const url = widgetURL(publicEndpoint, {
    lat, lon, region, name, lang,
    style:widgetStyle === "simple" ? "classic" : "city",
    showName:settings.name, images:settings.images, animated:settings.animated,
    days:settings.days, hours:settings.hours === "compact" ? 6 : settings.hours,
    sections:sections.join(",") || "none", motion:settings.motion.join(",") || "none"
  }, {regionCodes: true});
  return {source:url.href, alt:`${settings.name ? name + " " : ""}${weatherLabels[lang]}`};
}

function updatePreviewStatus() {
  let key = "testData";
  if (pending) key = "previewLoading";
  else if (previewError) key = "previewFailed";
  else if (retryTime > Date.now()) key = "previewWait";
  else if (scenario.value === "live") key = "liveWeather";
  const message = t(key).replace("{seconds}", String(Math.ceil((retryTime - Date.now()) / 1000)));
  if (previewStatus.textContent !== message) previewStatus.textContent = message;
}

function updateSettings() {
  const lang = languageControl.value;
  const name = placeName(selectedPlace, lang);
  const settings = displaySettings();
  const currentWidget = getWidget(settings,lang,name);
  embedCode.value = `<img src="${xmlEscape(currentWidget.source)}" width="480" alt="${xmlEscape(currentWidget.alt)}">`;
  const available = liveReport?.key === locationKey(selectedPlace);
  liveOption.disabled = !available;
  if (!available && scenario.value === "live") scenario.value = manualScenario;
  const live = scenario.value === "live";
  const data = live ? liveReport.data : sampleWeather(scenario.value);
  preview.lang = lang;
  preview.innerHTML = renderWeatherWidget({data, live, name, lang, style:widgetStyle, settings});
  updatePreviewStatus();
}

function lastPreviewRequest() {
  // Keep the cooldown across reloads when local storage is available.
  try {
    const stored = Number(localStorage.getItem(cooldownKey));
    if (Number.isFinite(stored)) return Math.max(stored, lastRequest);
  } catch {
    // A file URL may have no persistent storage.
  }
  return lastRequest;
}

async function loadLivePreview() {
  if (pending) return;
  const now = Date.now();
  const allowedAt = lastPreviewRequest() + cooldownMs;
  previewError = false;
  if (now < allowedAt) {
    if (retryTime !== allowedAt) {
      retryTime = allowedAt;
      setTimeout(updatePreviewStatus, allowedAt - now);
    }
    updatePreviewStatus();
    return;
  }

  retryTime = 0;
  lastRequest = now;
  try {
    localStorage.setItem(cooldownKey, String(now));
  } catch {
    // The in-memory timestamp still protects this page session.
  }

  const place = selectedPlace;
  pending = true;
  refresh.disabled = true;
  preview.setAttribute("aria-busy", "true");
  updatePreviewStatus();
  try {
    const data = await readLiveWeather(place.lat, place.lon);
    liveReport = {key:locationKey(place),data};
    if (liveReport.key === locationKey(selectedPlace)) {
      liveOption.disabled = false;
      scenario.value = "live";
    }
  } catch {
    previewError = locationKey(place) === locationKey(selectedPlace);
  } finally {
    pending = false;
    refresh.disabled = false;
    preview.removeAttribute("aria-busy");
    updateSettings();
  }
}

for (const button of styleButtons) {
  button.addEventListener("click", () => {
    widgetStyle = button.dataset.style;
    for (const item of styleButtons) item.setAttribute("aria-pressed", String(item === button));
    feedback.textContent = "";
    previewError = false;
    retryTime = 0;
    updateSettings();
  });
}
for (const input of [languageControl, ...Object.values(displayControls), ...motionInputs]) {
  input.addEventListener("change", () => {
    feedback.textContent = "";
    previewError = false;
    retryTime = 0;
    updateSettings();
  });
}
refresh.addEventListener("click", loadLivePreview);
scenario.addEventListener("change", () => {
  if (scenario.value !== "live") manualScenario = scenario.value;
  previewError = false;
  retryTime = 0;
  updateSettings();
});
select("#copy").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(embedCode.value);
  } catch {
    openTab(select("#tab-embed"));
    embedCode.focus();
    embedCode.select();
    if (!document.execCommand("copy")) {
      feedback.textContent = t("copyFallback");
      return;
    }
  }
  feedback.textContent = `${t("copied")} ${t("embedLegacy")}`;
});
const supportedLanguages = ["ko", "en", "ja"];
const pageLanguageControl = select("#page-language");
const pageURL = new URL(location.href);
const languageFromURL = new URLSearchParams(pageURL.hash.slice(1)).get("ui") ?? pageURL.searchParams.get("ui") ?? pageURL.searchParams.get("lang");
const browserLanguage = navigator.language.split("-")[0].toLowerCase();
let pageLanguage = [languageFromURL, browserLanguage, "en"].find((lang) => supportedLanguages.includes(lang));

function t(key) {
  return pageTranslations[key][supportedLanguages.indexOf(pageLanguage)];
}

function updatePageLanguage() {
  document.documentElement.lang = pageLanguage;
  document.title = `${t("pageTitle")} | ONEUL WEATHER`;
  pageLanguageControl.value = pageLanguage;
  for (const element of document.querySelectorAll("[data-i18n]")) {
    element.textContent = t(element.dataset.i18n);
  }
  for (const element of document.querySelectorAll("[data-i18n-label]")) {
    element.setAttribute("aria-label", t(element.dataset.i18nLabel));
  }
  locationPicker.translate();
  updateSelectedPlace();
  select("#guide-link").href = pageLanguage === "ko"
    ? "https://github.com/JSeong2024/ONEUL-WEATHER/blob/main/docs/README.ko.md"
    : "https://github.com/JSeong2024/ONEUL-WEATHER#readme";
  feedback.textContent = "";
  updateSettings();
}

pageLanguageControl.addEventListener("change", () => {
  pageLanguage = pageLanguageControl.value;
  const url = new URL(location.href);
  url.searchParams.set("ui", pageLanguage);
  try {
    history.replaceState(null, "", url.href);
  } catch {
    // Some browsers restrict query updates for file: URLs.
    location.hash = new URLSearchParams({ui: pageLanguage}).toString();
  }
  updatePageLanguage();
});

const initialWidgetLanguage = pageURL.searchParams.get("lang");
languageControl.value = supportedLanguages.includes(initialWidgetLanguage) ? initialWidgetLanguage : pageLanguage;
updatePageLanguage();
replayTitle();
scheduleBanner();
