// Run after stages 3 and 4, from repository root. Validate all anchors before writing.
import {readFile,writeFile} from 'node:fs/promises';
const paths=['scripts/build-preview.js','docs/preview.js','docs/builder.js','docs/weather-preview.js','docs/index.html'];
const files=Object.fromEntries(await Promise.all(paths.map(async p=>[p,(await readFile(p,'utf8')).replace(/\r\n/g,'\n')])));
function rep(p,a,b){if(files[p].split(a).length!==2)throw Error('Expected unique anchor in '+p+': '+a);files[p]=files[p].replace(a,()=>b);}
const b=paths[0],p=paths[1];
rep(b,"    ['city','city',{weather:'weather'}],",`    ['city-layers-manifest.generated','layerManifest',{}],
    ['city-layers','layers',{'city-layers-manifest.generated':'layerManifest'}],
    ['city-layer-renderer','layerRenderer',{'city-layers':'layers'}],
    ['city-layer-loader','layerLoader',{'city-layers':'layers'}],
    ['city','city',{weather:'weather','city-layer-renderer':'layerRenderer'}],`);
rep(b,'    if(/^import /m.test(source))',`    if(name==='city-layers-manifest.generated')source=source.replace('export default {','export const manifest = {');
    if(name==='city-layers')source=source.replace("import manifest from './city-layers-manifest.generated.js';",'const {manifest}=layerManifest;');
    if(/^import /m.test(source))`);
rep(b,"chunks.push('return {parseOptions:","chunks.push('return {cityLayerRequest:render.cityLayerRequest,validCityLayerBytes:layerLoader.validCityLayerBytes,createCityLayerLoader:layerLoader.createCityLayerLoader,loadCityLayerPair:layerLoader.loadCityLayerPair,parseOptions:");
rep(p,"import {widgetURL} from './location.js?v=9';", "import {widgetURL} from './location.js?v=9';\nimport {previewLayerAssets} from './city-preview-layers.js?v=140';");
rep(p," const [icons,scene]=await Promise.all([forecastArtwork(forecastArtworkFetcher,classic.forecastArtworkRequirements(o,weather)),astro?cityArtworkFor(weather,o,astro,artworkFetcher,date):{}]);",` const [icons,scene,layers]=await Promise.all([forecastArtwork(forecastArtworkFetcher,classic.forecastArtworkRequirements(o,weather)),astro?cityArtworkFor(weather,o,astro,artworkFetcher,date):{},previewLayerAssets(classic,o,weather,date,astro,artworkFetcher,assetBase)]);`);
rep(p,'engine.renderWeather(o,weather,date,astro,metadata)','engine.renderWeather(o,weather,date,astro,metadata,layers)');
rep(p,"./preview-engine.js?v=28","./preview-engine.js?v=140");
rep(paths[2],'./preview.js?v=32','./preview.js?v=140');
rep(paths[3],'./preview.js?v=32','./preview.js?v=140');
rep(paths[2],'`assets/banner-${name}.webp`','`assets/banner-${name}.webp?v=140`');
rep(paths[4],'src="assets/banner-sunny.webp"','src="assets/banner-sunny.webp?v=140"');
// Cache-bust the entry module regardless of its current version number.
const re=/(src="(?:\.\/)?builder\.js\?v=)\d+(\")/g;
if([...files[paths[4]].matchAll(re)].length!==1)throw Error('Expected builder entry version');
files[paths[4]]=files[paths[4]].replace(re,(_,prefix,suffix)=>prefix+'140'+suffix);
for(const path of paths)await writeFile(path,files[path]);
console.log('Stage 5 integration applied. Run npm run build:preview and npm run verify:preview.');
