import {coordinates} from "./location.js?v=9";
import {placeName} from "./place-name.js?v=4";
export {placeName};
import {mountPlaceSearch} from "./place-search.js?v=9";

export const defaultPlace = {
  lat: 37.506,
  lon: 127.006,
  countryCode: "KR",
  labelParts: {ko:{parent:"서울",leaf:"서초구"},en:{parent:"Seoul",leaf:"Seocho-gu"},ja:{parent:"ソウル",leaf:"瑞草区"}}
};

const mapPoint = ({lat, lon}) => [Math.max(-85, Math.min(85, lat)), lon];

let leafletLoading;
function loadLeaflet() {
  if (leafletLoading) return leafletLoading;
  leafletLoading = new Promise((resolve, reject) => {
    const base = "https://unpkg.com/leaflet@1.9.4/dist/";
    const css = document.createElement("link");
    css.rel = "stylesheet";
    css.href = base + "leaflet.css";
    css.integrity = "sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=";
    css.crossOrigin = "anonymous";
    const script = document.createElement("script");
    script.src = base + "leaflet.js";
    script.integrity = "sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=";
    script.crossOrigin = "anonymous";
    let remaining = 2;
    const fail = () => {
      clearTimeout(timer);
      css.remove();
      script.remove();
      reject(new Error("Leaflet failed to load."));
    };
    const timer = setTimeout(fail, 12000);
    css.onerror = script.onerror = fail;
    css.onload = script.onload = () => {
      if (--remaining !== 0) return;
      clearTimeout(timer);
      if (window.L) resolve(window.L);
      else fail();
    };
    document.head.append(css, script);
  }).catch(error => {
    leafletLoading = undefined;
    throw error;
  });
  return leafletLoading;
}

const select = id => document.getElementById(id);

export function mountLocationPicker({t, onSelect}) {
  const lat = select("lat");
  const lon = select("lon");
  const mapButton = select("open-map");
  const mapPanel = select("map-panel");
  const coordinateStatus = select("coordinate-status");
  let place = defaultPlace;
  let coordinateRevision=0;
  let map;
  let marker;
  let mapMessage = "";
  let coordinateMessage = "";
  const search=mountPlaceSearch({t,selectedName:()=>place===defaultPlace?"":placeName(place,document.documentElement.lang),onChoose(result){
    const {region,...point}=result;
    choose(region?{...point,region:region.code}:point,region);
  }});

  const adminRoot=select("regional-options"),adminStatus=select("admin-status"),adminRetry=select("admin-retry");
  let adminPicker,adminLoading,adminMessage="";
  function loadAdmin(){
    if(adminPicker||adminLoading||!adminRoot.open)return;
    adminMessage="regionsLoading";adminStatus.textContent=t(adminMessage);adminRetry.hidden=true;
    adminLoading=import("./admin-picker.js?v=5").then(({mountAdminPicker})=>{
      adminMessage="";adminStatus.textContent="";
      select("admin-country").disabled=false;
      adminPicker=mountAdminPicker({t,selectedCountry:()=>place===defaultPlace?'':place.countryCode,onChoose(next){
        choose({...next,...coordinates(next.lat,next.lon)},next.regionRow);
      }});
      adminPicker.translate();
    }).catch(()=>{
      adminMessage="regionsFailed";
      if(adminRoot.open){adminStatus.textContent=t(adminMessage);adminRetry.hidden=false;}
    }).finally(()=>{adminLoading=null;});
  }
  adminRoot.addEventListener("toggle",loadAdmin);
  adminRetry.addEventListener("click",loadAdmin);
  adminRoot.addEventListener("keydown",event=>{
    if(!adminPicker&&adminRoot.open&&event.key==="Escape"){event.preventDefault();adminRoot.open=false;adminRoot.querySelector("summary").focus();}
  });

  function translate() {
    adminPicker?.translate();
    if(!adminPicker)adminStatus.textContent=adminMessage?t(adminMessage):'';
    select("map-status").textContent = mapMessage ? t(mapMessage) : "";
    coordinateStatus.textContent = coordinateMessage ? t(coordinateMessage) : "";
    mapButton.textContent = t(mapPanel.hidden ? "openMap" : "closeMap");
    search.translate();
  }

  function choose(nextPlace, region, center = true) {
    ++coordinateRevision;
    place = region?{...nextPlace,regionRow:region,countryCode:'KR'}:nextPlace;
    if(adminPicker)adminPicker.cancel();else adminRoot.open=false;
    lat.value = place.lat;
    lon.value = place.lon;
    coordinateMessage = "";
    translate();
    if (map) {
      marker.setLatLng(mapPoint(place));
      if (center) map.setView(marker.getLatLng(), Math.max(9, map.getZoom()));
    }
    search.sync();
    onSelect(place);
  }

  function choosePoint(point, center) {
    const revision=++coordinateRevision;
    const commit=next=>{
      if(revision!==coordinateRevision)return;
      choose(next, undefined, center);
    };
    // Only Korean candidates need the administrative resolver.
    if(point.lat<32.5||point.lat>39||point.lon<124||point.lon>132){commit(point);return;}
    import("./admin-regions.js?v=5").then(({resolveCoordinatePlace})=>resolveCoordinatePlace(point)).then(commit,()=>commit(point));
  }

  function resizeMap() {
    if (map && !mapPanel.hidden) requestAnimationFrame(() => {
      if (map.getContainer().offsetWidth) map.invalidateSize();
    });
  }
  mapPanel.closest("details").addEventListener("toggle", resizeMap);
  mapButton.addEventListener("click", async () => {
    mapPanel.hidden = !mapPanel.hidden;
    mapButton.setAttribute("aria-expanded", String(!mapPanel.hidden));
    translate();
    if (mapPanel.hidden) return;
    if (map) {
      resizeMap();
      return;
    }
    mapMessage = "mapLoading";
    mapButton.disabled = true;
    translate();
    try {
      const L = await loadLeaflet();
      const point = mapPoint(place);
      map = L.map("map", {minZoom: 2, maxZoom: 18, maxBounds: [[-85, -180], [85, 180]], maxBoundsViscosity: 1})
        .setView(point, 9);
      const tiles = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 18, noWrap: true, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      });
      tiles.on("tileerror", () => {
        mapMessage = "mapFailed";
        translate();
      });
      tiles.addTo(map);
      marker = L.circleMarker(point, {radius: 7, color: "#fff", weight: 2, fillColor: "#2763b8", fillOpacity: 1, interactive: false}).addTo(map);
      map.on("click", ({latlng}) => {
        const lat = Math.max(-85, Math.min(85, latlng.lat));
        const lon = Math.max(-180, Math.min(180, latlng.lng));
        choosePoint(coordinates(lat, lon), false);
      });
      mapMessage = "";
      resizeMap();
    } catch {
      mapMessage = "mapFailed";
      mapPanel.hidden = true;
      mapButton.setAttribute("aria-expanded", "false");
    } finally {
      mapButton.disabled = false;
      translate();
    }
  });

  select("coordinate-form").addEventListener("submit", event => {
    event.preventDefault();
    try {
      choosePoint(coordinates(lat.value, lon.value), true);
    } catch {
      coordinateMessage = "invalidCoordinates";
      translate();
    }
  });

  return {resizeMap, translate,refreshName:search.refreshName};
}

