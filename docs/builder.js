import {defaultPlace, mountLocationPicker, placeName} from "./builder-location.js?v=11";
import {widgetURL} from "./location.js?v=141";
import {createPlaceLabelResolver} from "./place-labels.js?v=1";
import {embedCode, publicEndpoint} from "./service.js?v=141";
import {pageTranslations} from "./translations.js?v=16";
import {localPreview} from "./preview.js?v=141-cloud1";

const select = (selector) => document.querySelector(selector);
const tabs = [...document.querySelectorAll('[role="tab"]')];
let selectedPlace = defaultPlace;
const resolvePlaceLabel=createPlaceLabelResolver();
const pendingLabels=new WeakMap();
const locationPicker = mountLocationPicker({
  t,
  onSelect(place) {
    selectedPlace = place;
    updateSelectedPlace();
    updateSettings();
    refreshPlaceNames();
  }
});

function refreshPlaceNames(){
  const place=selectedPlace;
  let pending=pendingLabels.get(place);
  if(!pending){pending=new Set();pendingLabels.set(place,pending);}
  for(const lang of new Set([pageLanguage,languageControl.value])){
    if(pending.has(lang))continue;
    const request=resolvePlaceLabel(place,lang);
    if(!request)continue;
    pending.add(lang);
    request.then(label=>{
      pending.delete(lang);
      if(!label||selectedPlace!==place)return;
      (place.providerNames??={})[lang]=label;
      if(lang===pageLanguage){locationPicker.refreshName();updateSelectedPlace();}
      if(lang===languageControl.value)updateSettings();
    });
  }
}

function updateSelectedPlace() {
  select("#selected-place").textContent = selectedPlace===defaultPlace?"":placeName(selectedPlace, pageLanguage);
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
    const steps = horizontalTabs.matches ? {ArrowLeft:-1,ArrowRight:1} : {ArrowUp:-1,ArrowDown:1};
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
const bannerToggle=select("#banner-toggle");
let bannerPaused=false;
const bannerStopped=()=>bannerPaused||motionPreference.matches||document.hidden;
function syncBannerToggle(){bannerToggle.hidden=motionPreference.matches;bannerToggle.setAttribute("aria-pressed",String(bannerPaused));}
bannerToggle.addEventListener("click",()=>{bannerPaused=!bannerPaused;syncBannerToggle();scheduleBanner();});
const bannerNames = ["sunny", "cloudy", "rain", "snow", "dusk", "night"];
const bannerSources = bannerNames.map((name) => `assets/banner-${name}.webp?v=140`);
const heroCopy = select(".hero-copy");
let currentBanner = 0;
let nextBannerIndex = 1;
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
  if (!bannerStopped()) timer = setTimeout(nextBanner, 5500);
}

async function nextBanner() {
  if (transitionRunning) return;
  clearTimeout(timer);
  transitionRunning = true;
  const next = nextBannerIndex;
  nextBannerIndex = (next + 1) % bannerSources.length;
  try {
    if(next===currentBanner||bannerStopped())return;
    // Load only the next scene, keeping the visible scene until decoding succeeds.
    back.src = bannerSources[next];
    await back.decode();
    if(bannerStopped())return;
    if (!motionPreference.matches) {
      const frames = [{ opacity: 1 }, { opacity: 0 }];
      await front.animate(frames, { duration: 720, easing: "cubic-bezier(.25,.6,.3,1)" }).finished;
    }
    if(bannerStopped())return;
    front.classList.replace("front", "back");
    back.classList.replace("back", "front");
    [front, back] = [back, front];
    currentBanner = next;
  } catch {
    // Keep the last valid banner; the next scheduled transition can skip this asset.
  } finally {
    transitionRunning = false;
    scheduleBanner();
  }
}

document.addEventListener("visibilitychange", scheduleBanner);
motionPreference.addEventListener("change", ()=>{syncBannerToggle();scheduleBanner();if(currentWidget)queuePreview();});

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
  metrics: select("#show-metrics"), summary:select("#show-summary"), titleStyle:select("#title-style"),titleColor:select("#title-color"),titleSize:select("#title-size"),titleAlign:select("#title-align"),showTitle:select("#show-title"),markerStyle:select("#marker-style"),markerColor:select("#marker-color"),markerSize:select("#marker-size"),solarEvents:select("#solar-events"),
  images: select("#images"),
  animated: select("#animated"), dailyStyle:select("#daily-style"), dailyMode:select("#daily-mode"), hourStyle:select("#hour-style"), rainDisplay:select("#rain-display")
};
const bannerControls=select("#banner-outside");
const bannerInputs=[...bannerControls.querySelectorAll("input")];
const motionControls = select("#motion-controls");
const motionInputs = [...motionControls.querySelectorAll("input")];
let widgetStyle = "city";
let preferredDailyStyle="summary";
const forecastButtons=[...document.querySelectorAll("[data-forecast-select]")];
const horizontalTabs=matchMedia("(max-width: 830px)");
function syncTabOrientation(){select(".menu").setAttribute("aria-orientation",horizontalTabs.matches?"horizontal":"vertical");}
horizontalTabs.addEventListener("change",syncTabOrientation);syncTabOrientation();

function displaySettings() {
  const {name, days, hours, details, metrics, images, animated} = displayControls;
  animated.disabled = !images.checked;
  motionControls.disabled = !images.checked || !animated.checked;
  for (const button of styleButtons) button.disabled = !images.checked;
  bannerControls.disabled=widgetStyle!=='city'||!images.checked;
  bannerInputs.find(input=>input.value==='name').disabled=name.value==='none';
  bannerInputs.find(input=>input.value==='metrics').disabled=!displayControls.summary.checked;
  const bannerOutside=bannerControls.disabled?[]:bannerInputs.filter(input=>input.checked&&!input.disabled).map(input=>input.value);
  const {dailyStyle,dailyMode,hourStyle,rainDisplay}=displayControls;
  const dailyOff=Number(days.value)===0,hourlyOff=Number(hours.value)===0,longForecast=Number(days.value)>2;
  dailyStyle.value=longForecast&&preferredDailyStyle==='summary'?'cards':preferredDailyStyle;
  dailyStyle.disabled=dailyOff;dailyMode.disabled=dailyOff||dailyStyle.value==='summary';hourStyle.disabled=hourlyOff;
  rainDisplay.disabled=hourlyOff&&(dailyOff||dailyStyle.value==='summary');
  select('#daily-style-picker').disabled=dailyOff;select('#hour-style-picker').disabled=hourlyOff;
  for(const button of forecastButtons){
    const control=select('#'+button.dataset.forecastSelect);
    button.disabled=control.disabled||(control===dailyStyle&&longForecast&&button.dataset.value==='summary');
    button.setAttribute('aria-pressed',String(control.value===button.dataset.value));
  }
  select('#forecast-style-help').textContent=t(dailyOff?'dailyDisabled':longForecast?'longForecastHelp':dailyStyle.value+'Help');
  select('#banner-outside').querySelector('p').textContent=t(bannerControls.disabled?'bannerDisabled':'bannerOutsideHelp');
  return {
    bannerOutside,dailyStyle:dailyOff?"summary":dailyStyle.value,dailyMode:dailyMode.disabled?"daily":dailyMode.value,hourStyle:hourlyOff?"default":hourStyle.value,rainDisplay:rainDisplay.disabled?"auto":rainDisplay.value,
    name:name.value!=='none',nameMode:name.value, days:Number(days.value), hours:hours.value === "compact" ? "compact" : Number(hours.value),
    summary:displayControls.summary.checked,titleStyle:displayControls.titleStyle.value,titleColor:displayControls.titleColor.value,titleSize:displayControls.titleSize.value,titleAlign:displayControls.titleAlign.value,showTitle:displayControls.showTitle.checked,markerStyle:displayControls.markerStyle.value,markerColor:displayControls.markerColor.value,markerSize:displayControls.markerSize.value,solarEvents:displayControls.solarEvents.checked,details:details.checked, metrics:metrics.checked, images:images.checked, animated:images.checked&&animated.checked,
    motion:motionInputs.filter(input => input.checked).map(input => input.value)
  };
}

function getWidget(settings, lang, name) {
  const {lat, lon, region, countryCode} = selectedPlace;
  const sections = [];
  if (settings.details) sections.push("details");
  if (settings.days) sections.push("daily");
  if (settings.metrics) sections.push("metrics");
  if (settings.hours) sections.push("hourly");
  const values = {
    lat, lon, region, countryCode, name, lang,
    style:widgetStyle,summary:settings.summary,titleStyle:settings.titleStyle,...(settings.titleColor==='#182435'?{}:{titleColor:settings.titleColor}),titleSize:settings.titleSize,titleAlign:settings.titleAlign,showTitle:settings.showTitle,markerStyle:settings.markerStyle,markerColor:settings.markerColor,markerSize:settings.markerSize,solarEvents:settings.solarEvents,
    showName:settings.name, images:settings.images, animated:settings.animated,
    days:settings.days, hours:settings.hours === "compact" ? (widgetStyle==="city"&&settings.images?5:4) : settings.hours,
    ...(settings.dailyStyle!=="summary"?{dailyStyle:settings.dailyStyle,dailyMode:settings.dailyMode}:{}),...(settings.hourStyle!=="default"?{hourStyle:settings.hourStyle}:{}),...(settings.rainDisplay!=="auto"?{rainDisplay:settings.rainDisplay}:{}),
    bannerOutside:settings.bannerOutside.join(",")||"none",
    sections:sections.join(",") || "none", motion:settings.motion.join(",") || "none"
  };
  const url = widgetURL(publicEndpoint, values, {regionCodes: true});
  return {values, settings, source:url.href};
}

function updatePreviewStatus(message = previewMessage) {
  previewMessage = message;
  previewStatus.textContent = message ? t(message) : "";
}

// Page-only pointer tooltips; the embed remains a static SVG image.
const tip=select('#weather-tooltip');
let hovered=null;
function hideTooltip(){hovered=null;tip.classList.remove('visible');}
function showTooltip(node,x,y){
  if(hovered!==node){hovered=node;tip.textContent=node.dataset.weatherTooltip;tip.classList.add('visible');}
  tip.style.left=Math.max(6,Math.min(x,innerWidth-tip.offsetWidth-6))+'px';
  tip.style.top=Math.max(6,Math.min(y,innerHeight-tip.offsetHeight-6))+'px';
}
previewRoot.addEventListener('pointermove',event=>{
  const node=event.target.closest?.('[data-weather-tooltip]');
  if(!node){hideTooltip();return;}
  showTooltip(node,event.clientX+10,event.clientY+14);
});
previewRoot.addEventListener('focusin',event=>{
  const node=event.target.closest?.('[data-weather-tooltip]');
  if(node){const rect=node.getBoundingClientRect();showTooltip(node,rect.left,rect.bottom+6);}
});
previewRoot.addEventListener('focusout',hideTooltip);
previewRoot.addEventListener('keydown',event=>{if(event.key==='Escape')hideTooltip();});
preview.addEventListener('pointerleave',()=>{if(!previewRoot.activeElement)hideTooltip();});
async function showPreview(widget,revision,reload){
  try{
    const {values}=widget;
    const {svg,source,stale}=await localPreview(motionPreference.matches?{...values,animated:false}:values,{refresh:reload,forecastArtworkFetcher:fetch,workerOrigin:publicEndpoint});
    if(revision!==previewRevision)return;
    const doc=new DOMParser().parseFromString(svg,'image/svg+xml');
    if(doc.querySelector('parsererror'))throw Error('Invalid preview SVG');
    const node=document.importNode(doc.documentElement,true);
    node.classList.add('deployed-weather');node.style.cssText='display:block;width:100%;height:auto;max-width:480px;margin:auto';
    const focusStyle=doc.createElementNS("http://www.w3.org/2000/svg","style");focusStyle.textContent="[data-weather-tooltip]:focus-visible{outline:2px solid #146ff4;outline-offset:2px}";node.append(document.importNode(focusStyle,true));
    node.setAttribute("role","group");
    for(const item of node.querySelectorAll("[data-weather-tooltip]")){
      item.querySelectorAll("title").forEach(title=>title.remove());
      item.setAttribute("tabindex","0");item.setAttribute("role","img");item.setAttribute("aria-label",item.dataset.weatherTooltip);
    }
    preview.lang=values.lang;previewRoot.replaceChildren(node);preview.hidden=false;updatePreviewStatus(stale?'previewStale':source==='open-meteo'?'previewFallback':'');
  }catch{if(revision===previewRevision)updatePreviewStatus(previewRoot.firstChild?'previewRetained':'previewFailed');}
  finally{if(revision===previewRevision){refresh.disabled=false;preview.removeAttribute('aria-busy');}}
}

function queuePreview(reload = false) {
  clearTimeout(previewTimer);
  const revision = ++previewRevision;
  hideTooltip();
  refresh.disabled = true;
  preview.setAttribute("aria-busy", "true");
  updatePreviewStatus(previewRoot.firstChild?"previewUpdating":"previewLoading");
  previewTimer = setTimeout(showPreview, reload ? 0 : 200, currentWidget, revision, reload);
}

function updateSettings() {
  const lang = languageControl.value;
  const settings=displaySettings();
  const nextWidget = getWidget(settings, lang, placeName(selectedPlace, lang, settings.nameMode));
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
for(const button of forecastButtons)button.addEventListener("click",()=>{
  const control=select("#"+button.dataset.forecastSelect);
  if(control===displayControls.dailyStyle)preferredDailyStyle=button.dataset.value;
  control.value=button.dataset.value;updateSettings();
});
for (const input of [languageControl, ...Object.values(displayControls), ...motionInputs, ...bannerInputs]) {
  input.addEventListener("change", () => {
    feedback.textContent = "";
    updateSettings();
    if(input===languageControl)refreshPlaceNames();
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
 const uiLang=pageLanguage;
 const uiWords={ko:['오늘의 날씨 요약','위젯 타이틀','타이틀 색상','타이틀 크기','타이틀 정렬','타이틀 표시','지도 마커 스타일','지도 마커 색상','지도 마커 크기','일출·일몰 표시'],en:['Today summary','Widget title','Title color','Title size','Title alignment','Show title','Marker style','Marker color','Marker size','Sunrise and sunset'],ja:['今日の天気概要','ウィジェットタイトル','タイトル色','タイトルサイズ','タイトル位置','タイトル表示','地図マーカー','マーカー色','マーカーサイズ','日の出・日の入り']};
 const uiKeys=['summary','title',"titleColor","titleSize","titleAlign","showTitle","markerStyle","markerColor","markerSize","solarEvents"];
 for(const el of document.querySelectorAll('[data-ui141]'))el.textContent=(uiWords[uiLang]??uiWords.en)[uiKeys.indexOf(el.dataset.ui141)]??el.textContent;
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
  refreshPlaceNames();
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
syncBannerToggle();
replayTitle();
scheduleBanner();
