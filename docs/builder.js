import {defaultPlace, mountLocationPicker, placeName} from "./builder-location.js";
import {widgetURL} from "./location.js";
import {embedCode, publicEndpoint} from "./service.js?v=3";
import {pageTranslations} from "./translations.js?v=6";
import {localPreview} from "./preview.js?v=20";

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

const preview = select("#widget-preview");
const previewStatus = select("#preview-status");
const refresh = select("#refresh");
let previewMessage = "";
let currentWidget;
let previewTimer;
let previewRevision = 0;
const previewRoot=preview.attachShadow({mode:"open"});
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
  animated: select("#animated"), dailyStyle:select("#daily-style"), dailyMode:select("#daily-mode"), hourStyle:select("#hour-style"), rainDisplay:select("#rain-display")
};
const motionControls = select("#motion-controls");
const motionInputs = [...motionControls.querySelectorAll("input")];
let widgetStyle = "city";

function displaySettings() {
  const {name, days, hours, details, metrics, images, animated} = displayControls;
  animated.disabled = !images.checked;
  motionControls.disabled = !images.checked || !animated.checked;
  for (const button of styleButtons) button.disabled = !images.checked;
  const {dailyStyle,dailyMode,hourStyle,rainDisplay}=displayControls;
  if(Number(days.value)>2&&dailyStyle.value==='summary')dailyStyle.value='cards';
  dailyStyle.disabled=Number(days.value)===0;dailyMode.disabled=dailyStyle.disabled||dailyStyle.value==='summary';hourStyle.disabled=Number(hours.value)===0;
  select('#forecast-style-help').textContent=t(dailyStyle.value+'Help');
  return {
    dailyStyle:dailyStyle.value,dailyMode:dailyMode.value,hourStyle:hourStyle.value,rainDisplay:rainDisplay.value,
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
  const values = {
    lat, lon, region, name, lang,
    style:widgetStyle,
    showName:settings.name, images:settings.images, animated:settings.animated,
    days:settings.days, hours:settings.hours === "compact" ? (widgetStyle==="city"&&settings.images?5:4) : settings.hours,
    ...(settings.dailyStyle!=="summary"?{dailyStyle:settings.dailyStyle,dailyMode:settings.dailyMode}:{}),...(settings.hourStyle!=="default"?{hourStyle:settings.hourStyle}:{}),...(settings.rainDisplay!=="auto"?{rainDisplay:settings.rainDisplay}:{}),
    sections:sections.join(",") || "none", motion:settings.motion.join(",") || "none"
  };
  const url = widgetURL(publicEndpoint, values, {regionCodes: true});
  return {values, settings, source:url.href};
}

function updatePreviewStatus(message = previewMessage) {
  previewMessage = message;
  previewStatus.textContent = message ? t(message) : "";
}

// Page-only weather legend and pointer tooltips; the embed remains a static SVG image.
const tip=select('#weather-tooltip'),legend=select('#weather-legend'),legendContent=select('#weather-legend-content'),legendToggle=select('#weather-legend-toggle');
let hovered=null;
function hideTooltip(){hovered=null;tip.classList.remove('visible');}
previewRoot.addEventListener('pointermove',event=>{
  const node=event.target.closest?.('[data-weather-tooltip]');
  if(!node){hideTooltip();return;}
  if(hovered!==node){hovered=node;tip.textContent=node.dataset.weatherTooltip;tip.classList.add('visible');}
  tip.style.left=Math.min(event.clientX+10,innerWidth-tip.offsetWidth-6)+'px';
  tip.style.top=Math.min(event.clientY+14,innerHeight-tip.offsetHeight-6)+'px';
});
preview.addEventListener('pointerleave',hideTooltip);
legendToggle.addEventListener('click',()=>{legendContent.hidden=!legendContent.hidden;legendToggle.setAttribute('aria-expanded',String(!legendContent.hidden));});
function showLegend(svg){
  const items=new Map();
  for(const node of svg.querySelectorAll('[data-weather-tooltip]')){
    const name=node.dataset.weatherTooltip;if(items.has(name))continue;
    const artwork=node.querySelector('[data-weather-art]');items.set(name,artwork?.getAttribute('data-weather-art')??null);
    node.querySelectorAll('title').forEach(title=>title.remove());
  }
  legendContent.replaceChildren();
  for(const [name,art] of items){
    const row=document.createElement('div');if(art&&/^[a-z-]+$/.test(art)){const img=document.createElement('img');img.src='assets/weather/'+art+'.png';img.alt='';row.append(img);}const span=document.createElement('span');span.textContent=name;row.append(span);legendContent.append(row);
  }
  legend.hidden=!items.size;
}
async function showPreview(widget,revision,reload){
  try{
    const {values}=widget;
    const {svg}=await localPreview(values,{refresh:reload,forecastArtworkFetcher:fetch});
    if(revision!==previewRevision)return;
    const doc=new DOMParser().parseFromString(svg,'image/svg+xml');
    if(doc.querySelector('parsererror'))throw Error('Invalid preview SVG');
    const node=document.importNode(doc.documentElement,true);
    node.classList.add('deployed-weather');node.style.cssText='display:block;width:100%;height:auto;max-width:480px;margin:auto';showLegend(node);
    preview.lang=values.lang;previewRoot.replaceChildren(node);preview.hidden=false;updatePreviewStatus('');
  }catch{if(revision===previewRevision)updatePreviewStatus('previewFailed');}
  finally{if(revision===previewRevision){refresh.disabled=false;preview.removeAttribute('aria-busy');}}
}

function queuePreview(reload = false) {
  clearTimeout(previewTimer);
  const revision = ++previewRevision;
  preview.hidden = true;hideTooltip();legend.hidden=true;
  previewRoot.replaceChildren();
  refresh.disabled = true;
  preview.setAttribute("aria-busy", "true");
  updatePreviewStatus("previewLoading");
  previewTimer = setTimeout(showPreview, reload ? 0 : 200, currentWidget, revision, reload);
}

function updateSettings() {
  const lang = languageControl.value;
  const nextWidget = getWidget(displaySettings(), lang, placeName(selectedPlace, lang));
  if (currentWidget?.source !== nextWidget.source || currentWidget.settings.hours !== nextWidget.settings.hours) {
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
