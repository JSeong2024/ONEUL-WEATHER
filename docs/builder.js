import {defaultPlace, mountLocationPicker, placeName} from "./builder-location.js";
import {widgetURL} from "./location.js";
import {checkService, embedCode, publicEndpoint, supportsForecastLayout} from "./service.js?v=3";
import {pageTranslations} from "./translations.js?v=4";

const select = (selector) => document.querySelector(selector);
const tabs = [...document.querySelectorAll('[role="tab"]')];
let selectedPlace = defaultPlace;
const locationPicker = mountLocationPicker({
  t,
  onSelect(place) {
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
const previewStatus = select("#preview-status");
const refresh = select("#refresh");
const workerStatus = checkService(publicEndpoint).catch(() => null);
let previewMessage = "";
let currentWidget;
let previewTimer;
let previewRevision = 0;
let previewObjectURL;
const embedFields = {markdown: select("#embed-markdown"), html: select("#embed-code")};
const embedFeedback = select("#embed-feedback");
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
    name:name.checked, days:Number(days.value), hours:Number(hours.value),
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
  const values = {
    lat, lon, region, name, lang,
    style:widgetStyle,
    showName:settings.name, images:settings.images, animated:settings.animated,
    days:settings.days, hours:settings.hours,
    sections:sections.join(",") || "none", motion:settings.motion.join(",") || "none"
  };
  const url = widgetURL(publicEndpoint, values, {regionCodes: true});
  return {values, metrics:settings.metrics, source:url.href, alt:`${settings.name ? name + " " : ""}${weatherLabels[lang]}`};
}

function updatePreviewStatus(message = previewMessage) {
  previewMessage = message;
  previewStatus.textContent = message ? t(message) : "";
}

function clearPreview() {
  preview.hidden = true;
  preview.replaceChildren();
  if (previewObjectURL) URL.revokeObjectURL(previewObjectURL);
  previewObjectURL = undefined;
}

function loadImage(source) {
  const image = new Image();
  return new Promise((resolve, reject) => {
    const finish = (loaded) => {
      clearTimeout(timeout);
      image.onload = image.onerror = null;
      if (loaded) return resolve(image);
      image.removeAttribute("src");
      reject(new Error("Unable to load the weather SVG."));
    };
    const timeout = setTimeout(() => finish(false), 8000);
    image.onload = () => finish(true);
    image.onerror = () => finish(false);
    image.src = source;
  });
}

async function showPreview(widget, revision, reload) {
  let objectURL;
  try {
    const service = await workerStatus;
    if (revision !== previewRevision) return;
    let image;
    if (supportsForecastLayout(service?.version) && (!widget.metrics || service.metricsTiles)) {
      const url = new URL(widget.source);
      // The Worker ignores tracking parameters when calculating forecast options.
      if (reload) url.searchParams.set("utm_content", "preview-" + Date.now());
      image = await loadImage(url.href);
    } else {
      const {localPreview} = await import("./preview.js?v=14");
      if (revision !== previewRevision) return;
      const {svg} = await localPreview(widget.values, {refresh: reload});
      if (revision !== previewRevision) return;
      objectURL = URL.createObjectURL(new Blob([svg], {type: "image/svg+xml"}));
      image = await loadImage(objectURL);
    }
    if (revision !== previewRevision) return;
    image.alt = widget.alt;
    image.lang = widget.values.lang;
    image.width = 480;
    preview.replaceChildren(image);
    preview.hidden = false;
    previewObjectURL = objectURL;
    objectURL = undefined;
    updatePreviewStatus("");
  } catch {
    if (revision === previewRevision) updatePreviewStatus("previewFailed");
  } finally {
    if (objectURL) URL.revokeObjectURL(objectURL);
    if (revision === previewRevision) {
      refresh.disabled = false;
      preview.removeAttribute("aria-busy");
    }
  }
}

function queuePreview(reload = false) {
  clearTimeout(previewTimer);
  const revision = ++previewRevision;
  clearPreview();
  refresh.disabled = true;
  preview.setAttribute("aria-busy", "true");
  updatePreviewStatus("previewLoading");
  previewTimer = setTimeout(showPreview, reload ? 0 : 200, currentWidget, revision, reload);
}

function updateSettings() {
  const lang = languageControl.value;
  const nextWidget = getWidget(displaySettings(), lang, placeName(selectedPlace, lang));
  if (currentWidget?.source !== nextWidget.source) {
    for (const [format, field] of Object.entries(embedFields)) {
      field.value = embedCode(nextWidget.source, format);
    }
    embedFeedback.textContent = "";
    feedback.textContent = "";
    currentWidget = nextWidget;
    queuePreview();
  } else {
    updatePreviewStatus();
  }
}

for (const button of styleButtons) {
  button.addEventListener("click", () => {
    widgetStyle = button.dataset.style;
    for (const item of styleButtons) item.setAttribute("aria-pressed", String(item === button));
    feedback.textContent = "";
    updateSettings();
  });
}
for (const input of [languageControl, ...Object.values(displayControls), ...motionInputs]) {
  input.addEventListener("change", () => {
    feedback.textContent = "";
    updateSettings();
  });
}
refresh.addEventListener("click", () => queuePreview(true));
for (const button of document.querySelectorAll("[data-copy-format]")) {
  button.addEventListener("click", async () => {
    const field = embedFields[button.dataset.copyFormat];
    let status = button.id === "copy" ? feedback : embedFeedback;
    let copied = false;
    try {
      await navigator.clipboard.writeText(field.value);
      copied = true;
    } catch {
      openTab(select("#tab-embed"));
      field.focus();
      field.select();
      status = embedFeedback;
      try {
        copied = document.execCommand("copy");
      } catch {
        // The selected code remains available for manual copying.
      }
    }
    status.textContent = t(copied ? "copied" : "copyFallback");
  });
}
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
  embedFeedback.textContent = "";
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
