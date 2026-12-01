// Run after stage 3 integration (use --static for a fresh integration).
import {readFile,writeFile} from 'node:fs/promises';
const paths=['src/index.js','src/render.js','scripts/refresh.js','scripts/prepare-assets.js','wrangler.toml','package.json','.gitignore'];
const files=Object.fromEntries(await Promise.all(paths.map(async p=>[p,(await readFile(p,'utf8').catch(e=>{if(p==='.gitignore'&&e.code==='ENOENT')return '';throw e})).replace(/\r\n/g,'\n')])));
function rep(p,a,b){if(files[p].split(a).length!==2)throw Error('Expected unique anchor in '+p+': '+a);files[p]=files[p].replace(a,()=>b);}
const index='src/index.js',render='src/render.js',refresh='scripts/refresh.js',build='scripts/prepare-assets.js';
if(files[index].includes('bindingLayerReader'))throw Error('Stage 4 already applied');
const oldEmbed="\nconst {cityLayerFiles}=await import('../src/city-layers.js');\nfor(const [key,path] of Object.entries(cityLayerFiles)){\n  const bytes=await readFile(new URL(path,root));\n  if(!isCityWebP(bytes))throw new Error('Invalid City layer: '+path);\n  cityAssets[key]='data:image/webp;base64,'+bytes.toString('base64');\n}";
if(files[build].includes(oldEmbed))rep(build,oldEmbed,'');
if(files[build].includes('cityLayerFiles'))throw Error('Unexpected existing layer embedding');
rep(render,'export function renderWeather(o,w,renderTime=new Date(),astronomy=null,metadata=null){','export function renderWeather(o,w,renderTime=new Date(),astronomy=null,metadata=null,layerAssets={}){');
rep(render,'renderCityScene(weather,kind,sceneMode,cityAssets,','renderCityScene(weather,kind,sceneMode,{...cityAssets,...layerAssets},');
// Share exact scene conditions and civil time with the renderer.
rep(render,'export {escapeXml,condition};',`export {escapeXml,condition};
export function cityLayerRequest(o,w,date,astro){
  const {weather,kind,scene}=citySceneConditions(w,condition(w.code),o.scene,astro?.event);
  return {weather,kind,scene,latitude:o.lat,localDate:localWeatherTime(weather,date),event:astro?.event};
}`);
rep(index,"import {renderWeather,renderError} from './render.js';", "import {renderWeather,renderError,cityLayerRequest} from './render.js';\nimport {createCityLayerLoader,bindingLayerReader,loadCityLayerPair} from './city-layer-loader.js';");
rep(index,"kmaServiceKey=''}={})", "kmaServiceKey='',assetBinding=null}={})");
rep(index,'const svg=renderWeather(options,weather,now,astro,metadata);',`const layers=options.style==='city'&&options.images!==false&&assetBinding
      ? await loadCityLayerPair(cityLayerRequest(options,weather,now,astro),createCityLayerLoader(bindingLayerReader(assetBinding,url.origin))) : {};
    const svg=renderWeather(options,weather,now,astro,metadata,layers);`);
rep(index,"kmaServiceKey:env?.KMA_SERVICE_KEY??''", "kmaServiceKey:env?.KMA_SERVICE_KEY??'',assetBinding:env?.ASSETS??null");
rep(index,'weatherTimeEpoch:true}', 'weatherTimeEpoch:true,cityLayerStaticAssets:!!assetBinding}');
rep(refresh,"import {renderWeather} from '../src/render.js';", "import {renderWeather,cityLayerRequest} from '../src/render.js';\nimport {createCityLayerLoader,loadCityLayerPair} from '../src/city-layer-loader.js';");
rep(refresh,'const results=variants.flatMap(',`const loader=createCityLayerLoader(path=>readFile(path));
const layerAssets=await loadCityLayerPair(cityLayerRequest(options,weather,renderTime,astronomy),loader);
const results=variants.flatMap(`);
rep(refresh,"style==='classic'?null:astronomy,metadata);", "style==='classic'?null:astronomy,metadata,style==='city'?layerAssets:{});");
if(/^\[assets\]/m.test(files['wrangler.toml']))throw Error('Existing assets configuration needs review');
files['wrangler.toml']+='\n[assets]\ndirectory = "./dist/worker-assets"\nbinding = "ASSETS"\nrun_worker_first = false\n';
const pkg=JSON.parse(files['package.json']);
pkg.scripts['prepare:assets']='node scripts/prepare-city-layer-manifest.mjs && node scripts/prepare-assets.js && node scripts/prepare-city-static.mjs';
pkg.scripts['verify:assets']='node scripts/prepare-city-layer-manifest.mjs --check && node scripts/prepare-assets.js --strict && node scripts/prepare-city-static.mjs';
files['package.json']=JSON.stringify(pkg,null,2)+'\n';
if(!files['.gitignore'].split(/\r?\n/).includes('/dist/worker-assets/'))files['.gitignore']+='\n/dist/worker-assets/\n';
for(const p of paths)await writeFile(p,files[p]);
console.log('Stage 4 integration applied; run npm test and npm run prepare:assets.');
