import {coordinates} from "./location.js?v=9";
import {placeName} from "./place-name.js?v=2";
export {placeName};
import {mountPlaceSearch} from "./place-search.js?v=5";
import {mountSearchableSelect} from "./searchable-select.js?v=1";
import {loadKoreanRegions} from "./regions.js";
import {koreanAdminIndex,adminPlace,resolveCoordinatePlace,isKoreanCoordinateCandidate} from "./admin-regions.js?v=2";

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
const unique = values => [...new Set(values.filter(Boolean))].sort((a, b) => a.localeCompare(b, "ko"));

export function mountLocationPicker({t, onSelect}) {
  const admin = select("regional-options");
  const province = select("kr-province");
  const district = select("kr-district");
  const town = select("kr-town");
  const lat = select("lat");
  const lon = select("lon");
  const mapButton = select("open-map");
  const mapPanel = select("map-panel");
  const coordinateStatus = select("coordinate-status");
  const regionPickers=new Map([province,district,town].map(input=>[input,mountSearchableSelect(input,{
    label:()=>input.closest("label")?.querySelector("span")?.textContent||"",
    empty:()=>t("searchEmpty"),words:true
  })]));
  let place = defaultPlace;
  let selectedRegion;
  let catalog;
  let coordinateRevision=0;
  let map;
  let marker;
  let regionMessage = "";
  let mapMessage = "";
  let coordinateMessage = "";
  const search=mountPlaceSearch({t,selectedName:()=>placeName(place,document.documentElement.lang),onChoose(result){
    const {region,...point}=result;
    choose(region?{...point,region:region.code}:point,region);
    if(catalog&&admin.open)syncRegions();
  }});

  function translate() {
    if (catalog) {
      for (const [input, key] of [[province, "chooseProvince"], [district, "entireProvince"], [town, "entireDistrict"]]) {
        if (input.options.length) input.options[0].textContent = t(key);
      }
    }
    select("kr-status").textContent = regionMessage ? t(regionMessage) : "";
    select("map-status").textContent = mapMessage ? t(mapMessage) : "";
    coordinateStatus.textContent = coordinateMessage ? t(coordinateMessage) : "";
    mapButton.textContent = t(mapPanel.hidden ? "openMap" : "closeMap");
    for(const picker of regionPickers.values())picker.sync();
    search.translate();
  }

  function choose(nextPlace, region, center = true) {
    ++coordinateRevision;
    place = region?{...nextPlace,regionRow:region,countryCode:'KR'}:nextPlace;
    selectedRegion = region;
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
      if(catalog&&admin.open)syncRegions();
    };
    if(!isKoreanCoordinateCandidate(point)){commit(point);return;}
    resolveCoordinatePlace(point).then(commit);
  }

  function populate(input, items, placeholder) {
    input.replaceChildren(new Option(t(placeholder), ""), ...items.map(([value, label]) => new Option(label, value)));
    input.disabled = items.length === 0;
    regionPickers.get(input)?.sync();
  }

  function populateDistricts() {
    const parent=catalog.byPath(province.value);
    const names=unique(parent?catalog.children(parent.id).map(node=>node.legacyRow.district):[]);
    populate(district, names.map(name => [name, name.replace(/^(.+?시)(.+구)$/u, "$1 $2")]), "entireProvince");
  }

  function populateTowns() {
    const parent=catalog.byPath(province.value,district.value);
    const matches=parent?catalog.children(parent.id).filter(node=>node.level==="town").map(node=>node.legacyRow):[];
    populate(town, matches.map(row => [row.code, row.town]), "entireDistrict");
  }

  function syncRegions() {
    if (!province.options.length) {
      populate(province, unique(catalog.children().map(node => node.legacyRow.province)).map(name => [name, name]), "chooseProvince");
    }
    province.value = selectedRegion?.province ?? (place === defaultPlace ? "서울특별시" : "");
    populateDistricts();
    district.value = selectedRegion?.district ?? (place === defaultPlace ? "서초구" : "");
    populateTowns();
    town.value = selectedRegion?.town ? selectedRegion.code : "";
    for(const picker of regionPickers.values())picker.sync();
  }

  function chooseRegion() {
    const node=town.value?catalog.get('KR:'+town.value):catalog.byPath(province.value,district.value);
    const next=adminPlace(node);
    if(next)choose({...next,...coordinates(next.lat,next.lon)},node.legacyRow);
  }

  admin.addEventListener("toggle", async () => {
    if (!admin.open) return;
    regionMessage = catalog ? "" : "regionsLoading";
    translate();
    try {
      catalog ??= koreanAdminIndex(await loadKoreanRegions());
      syncRegions();
      regionMessage = "";
    } catch {
      regionMessage = "regionsFailed";
    }
    translate();
  });
  province.addEventListener("change", () => {
    populateDistricts();
    populateTowns();
    chooseRegion();
  });
  district.addEventListener("change", () => {
    populateTowns();
    chooseRegion();
  });
  town.addEventListener("change", chooseRegion);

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

  return {resizeMap, translate};
}

