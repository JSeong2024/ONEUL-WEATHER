import {selectCityLayers} from './city-layers.js';
export function resolveCityScene(weather,kind,scene,assets,options,localDate,event){
  return selectCityLayers({weather,kind,scene,latitude:options?.lat,localDate,event,available:key=>!!assets[key]});
}
export function renderLayerClouds(selection,weather,options,assets,date){
  if(!options?.animated||(options.motion&&!options.motion.includes('clouds'))||!selection.cloudCount)return '';
  const night=weather.day===false, time=night?'night':'day';
  const count=selection.cloudCount, periods=count===2?[108,143]:[157,181,209,237];
  const epoch=Number.isFinite(date?.getTime())?date.getTime()/1000:0;
  const clouds=periods.map((period,i)=>{
    const key='cloud-'+(i%2?'soft':'wispy')+'-'+time;
    const width=[142,113,161,127][i],height=width*60/160,y=[6,34,-5,53][i];
    const delay=-(((epoch%period+period)%period+period*i/count)%period);
    const art=assets[key]?`<image data-city-artwork="${key}" width="${width}" height="${height}" href="${assets[key]}"/>`:`<path transform="scale(${width/160})" d="M0 22Q17 13 33 17Q45 3 61 13Q78 -1 99 12Q123 9 136 22Q147 24 154 26H10Z" fill="${night?'#8497ba':'#ecf4ff'}"/>`;
    return `<g transform="translate(0 ${y})"><g class="city-layer-cloud" data-city-cloud="${i+1}" style="animation:city-layer-drift ${period}s linear ${delay.toFixed(3)}s infinite">${art}</g></g>`;
  }).join('');
  return `<style>@keyframes city-layer-drift{from{transform:translateX(-170px)}to{transform:translateX(440px)}}@media(prefers-reduced-motion:reduce){.city-layer-cloud{display:none}}</style><g data-city-effect="clouds" aria-hidden="true" opacity="${night?.42:.64}">${clouds}</g>`;
}
const image=(key,assets,layer)=>`<image data-city-layer="${layer}" width="440" height="248" preserveAspectRatio="none" href="${assets[key]}"/>`;
export function composeLayeredCity({selection,assets,weather,options,date,stars='',meteor='',celestial='',foreground='',shade=''}){
  if(selection.mode!=='layered'||!assets[selection.sky]||!assets[selection.landscape])return null;
  return image(selection.sky,assets,'sky')+stars+meteor+celestial+renderLayerClouds(selection,weather,options,assets,date)+image(selection.landscape,assets,'landscape')+foreground+shade;
}
