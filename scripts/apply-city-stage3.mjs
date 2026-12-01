// Run from repository root, after copying the cumulative package. Fail closed on changed anchors.
import {readFile,writeFile} from 'node:fs/promises';
const cityPath='src/city.js',buildPath='scripts/prepare-assets.js';
let city=(await readFile(cityPath,'utf8')).replace(/\r\n/g,'\n'),build=(await readFile(buildPath,'utf8')).replace(/\r\n/g,'\n');
function replace(s,a,b){if(s.split(a).length!==2)throw Error('Expected exactly one source anchor: '+a.slice(0,100));return s.replace(a,()=>b)}
if(city.includes("from './city-layer-renderer.js'"))throw Error('Stage 3 already applied');
city=replace(city,"import {civilStamp} from './weather.js';","import {civilStamp} from './weather.js';\nimport {resolveCityScene,composeLayeredCity,renderLayerClouds} from './city-layer-renderer.js';");
city=replace(city,"function cityWeatherMotion(weather, kind, scene, options, assets, eclipse=false) {","function cityWeatherMotion(weather, kind, scene, options, assets, eclipse=false, skipClouds=false) {");
city=replace(city,'if (soft) {','if (soft && !skipClouds) {');
city=replace(city,"if((kind===1||kind===2)&&enabled('clouds')&&!eclipse){","if((kind===1||(kind===2&&weather.code!==3))&&enabled('clouds')&&!eclipse){");
city=replace(city,'  if (!key) return \'\';','  const selection=resolveCityScene(weather,kind,scene,assets,options,date?localWeatherTime(weather,date):null,event);\n  if (!key && selection.mode!==\'layered\') return \'\';');
city=replace(city,"const twilight = key === 'clear-dawn' || key === 'clear-dusk';","const twilight = selection.mode==='legacy' && (key === 'clear-dawn' || key === 'clear-dusk');");
city=replace(city,'const stars = cityStars(weather,kind,scene,key,options,event,actual);',"const stars = cityStars(weather,kind,scene,selection.mode==='layered'&&selection.time==='night'?'clear-night':key,options,event,actual);");
const old='${shade}${stars}${meteor}${celestial}${cityWeatherMotion(weather, kind, scene, options, assets, !!eclipse)}';
const image='<image width="440" height="248" preserveAspectRatio="xMidYMid meet" href="${assets[key]}" clip-path="url(#city-scene-clip)"/>';
city=replace(city,'  return `<svg x="20" y="60"',`  const layered=composeLayeredCity({selection,assets,weather,options,date,stars,meteor,celestial,foreground:cityWeatherMotion(weather,kind,scene,options,assets,!!eclipse,true),shade});\n  const legacy=layered===null?\`${image}\${shade}\${stars}\${meteor}\${celestial}\${cityWeatherMotion(weather,kind,scene,options,assets,!!eclipse,true)}\${renderLayerClouds({cloudCount:selection.cloudCount},weather,options,assets,date)}\`:'';\n  return \`<svg x="20" y="60"`);
city=replace(city,image+old,'<g clip-path="url(#city-scene-clip)">${layered??legacy}</g>');
city=replace(city,'data-background="${key}"${attributes}', 'data-background="${key??selection.sky}"${attributes} data-city-renderer="${selection.mode}"');
// Temporary embedding for stage 3; stage 4 will replace it with static assets.
if(!process.argv.includes("--static"))build=replace(build,"const cityAssets={};","const cityAssets={};\nconst {cityLayerFiles}=await import('../src/city-layers.js');\nfor(const [key,path] of Object.entries(cityLayerFiles)){\n  const bytes=await readFile(new URL(path,root));\n  if(!isCityWebP(bytes))throw new Error('Invalid City layer: '+path);\n  cityAssets[key]='data:image/webp;base64,'+bytes.toString('base64');\n}");
await writeFile(cityPath,city);await writeFile(buildPath,build);console.log('Stage 3 source integration applied. Run npm test before deploying.');
