import {readFile,writeFile,rename} from 'node:fs/promises';
import {cityFiles,isCityWebP,cityMoonFiles,cityEclipseFiles,isCityEclipsePNG,cityEffectFiles,isCityEffectWebP} from '../src/city.js';

const root=new URL('../',import.meta.url);
const scenes=['clear','cloudy','rainy','snowy','foggy','dust'];
const assets={};
for(const scene of scenes)for(const time of ['day','night']){
  const key=scene+'_'+time;
  const path='assets/pixel/backgrounds/pixel_bg_'+key+'.png';
  let bytes;
  try{bytes=await readFile(new URL(path,root));}
  catch{throw new Error('Missing '+path+'. Extract the Pixel asset pack into the repository root.');}
  if(bytes.length<33||bytes.length>100000||bytes.subarray(0,8).toString('hex')!=='89504e470d0a1a0a'||bytes.toString('ascii',12,16)!=='IHDR'||bytes.readUInt32BE(16)!==220||bytes.readUInt32BE(20)!==72)throw new Error('Invalid PNG asset: '+path+' (expected 220 × 72, at most 100 KB)');
  assets[key]='data:image/png;base64,'+bytes.toString('base64');
}
const sprites=[
  ['celestial','sun',24,24],['celestial','moon_phases',96,48],['celestial','stars',32,8],
  ['atmosphere','clouds',144,48],['atmosphere','fog_layers',110,72],['atmosphere','dust_particles',32,8],
  ['precipitation','rain_particles',24,16],['precipitation','snow_particles',32,8],['precipitation','hail_particles',24,8],['precipitation','lightning',96,48],
  ['icons','weather_icons',192,192]
];
const missing=[];
for(const [dir,key,w,h] of sprites){
  const path='assets/pixel/'+dir+'/'+key+'.png';
  let bytes;
  try{bytes=await readFile(new URL(path,root));}catch(error){if(error.code!=='ENOENT')throw error;missing.push(path);continue;}
  if(bytes.length<33||bytes.length>100000||bytes.subarray(0,8).toString('hex')!=='89504e470d0a1a0a'||bytes.toString('ascii',12,16)!=='IHDR'||bytes.readUInt32BE(16)!==w||bytes.readUInt32BE(20)!==h)throw new Error('Invalid sprite PNG: '+path);
  // PNG truecolor/grayscale alpha or indexed transparency chunk.
  if(![4,6].includes(bytes[25])&&!bytes.includes(Buffer.from('tRNS')))throw new Error('Sprite has no transparency: '+path);
  assets[key]='data:image/png;base64,'+bytes.toString('base64');
}
if(missing.length){
  if(missing.length!==sprites.length||process.argv.includes('--strict'))throw new Error('Missing sprite PNG files:\n'+missing.join('\n'));
  console.warn('Animation asset pack is not installed. Using the v0.3.1 renderer until all 11 PNGs are added.');
}
const eclipseSheets=[['solar_eclipse_partial',128,64],['solar_eclipse_special',64,64],['lunar_eclipse_penumbral',48,48],['lunar_eclipse_partial',96,48],['lunar_eclipse_total',72,24]];
const missingEclipse=[];
for(const [key,w,h] of eclipseSheets){
  const path='assets/pixel/eclipse/'+key+'.png';
  let bytes;
  try{bytes=await readFile(new URL(path,root));}catch(error){if(error.code!=='ENOENT')throw error;missingEclipse.push(path);continue;}
  if(bytes.length<33||bytes.length>100000||bytes.subarray(0,8).toString('hex')!=='89504e470d0a1a0a'||bytes.toString('ascii',12,16)!=='IHDR'||bytes.readUInt32BE(16)!==w||bytes.readUInt32BE(20)!==h||(![4,6].includes(bytes[25])&&!bytes.includes(Buffer.from('tRNS'))))throw new Error('Invalid eclipse PNG: '+path);
  assets[key]='data:image/png;base64,'+bytes.toString('base64');
}
if(missingEclipse.length){
  if(missingEclipse.length!==eclipseSheets.length||process.argv.includes('--strict'))throw new Error('Missing eclipse PNG files:\n'+missingEclipse.join('\n'));
  console.warn('Eclipse artwork not installed. Normal weather artwork remains available.');
}
const cityAssets={};
for(const [key,name] of Object.entries(cityFiles)){
  const path='assets/city/backgrounds/'+name;
  const bytes=await readFile(new URL(path,root)).catch(error=>{
    if(error.code==='ENOENT')return null;
    throw error;
  });
  if(!bytes){if(process.argv.includes('--strict'))throw new Error('Missing City artwork: '+path);continue;}
  if(!isCityWebP(bytes))throw new Error('Invalid City background: '+path+' (expected WebP, at most 1 MB)');
  cityAssets[key]='data:image/webp;base64,'+bytes.toString('base64');
}
for(const [key,name] of Object.entries(cityMoonFiles)){
  const path='assets/city/celestial/'+name;
  const bytes=await readFile(new URL(path,root)).catch(error=>{
    if(error.code==='ENOENT')return null;
    throw error;
  });
  if(!bytes){if(process.argv.includes('--strict'))throw new Error('Missing City artwork: '+path);continue;}
  if(!isCityWebP(bytes))throw new Error('Invalid City Moon: '+path+' (expected WebP, at most 1 MB)');
  cityAssets[key]='data:image/webp;base64,'+bytes.toString('base64');
}
for(const name of new Set(Object.values(cityEclipseFiles))){
  const path='assets/city/eclipse/'+name;
  const bytes=await readFile(new URL(path,root)).catch(error=>{
    if(error.code==='ENOENT')return null;
    throw error;
  });
  if(!bytes){if(process.argv.includes('--strict'))throw new Error('Missing City artwork: '+path);continue;}
  if(!isCityEclipsePNG(bytes))throw new Error('Invalid City eclipse: '+path+' (expected 256 × 256 RGBA PNG, at most 260 KB)');
  cityAssets[name]='data:image/png;base64,'+bytes.toString('base64');
}
for(const [key,[name]] of Object.entries(cityEffectFiles)){
  const path='assets/city/effects/'+name;
  const bytes=await readFile(new URL(path,root)).catch(error=>{
    if(error.code==='ENOENT')return null;
    throw error;
  });
  if(!bytes){if(process.argv.includes('--strict'))throw new Error('Missing City effect: '+path);continue;}
  if(!isCityEffectWebP(bytes,key))throw new Error('Invalid City effect: '+path+' (expected transparent static WebP within size and dimension limits)');
  cityAssets[key]='data:image/webp;base64,'+bytes.toString('base64');
}
// Reuse the shipped weather icons in the self-contained Worker SVG.
for(const key of ['sunny','night','partly','partly-night','mostly','mostly-night','cloudy','fog','fog-night','rain','showers','showers-night','snow','sleet','thunder']){
  const path='docs/assets/weather/'+key+'.png';
  const bytes=await readFile(new URL(path,root));
  if(bytes.length<33||bytes.length>200000||bytes.subarray(0,8).toString('hex')!=='89504e470d0a1a0a'||bytes.toString('ascii',12,16)!=='IHDR'||bytes.readUInt32BE(16)!==bytes.readUInt32BE(20)||bytes.readUInt32BE(16)<128||bytes.readUInt32BE(16)>192||(![4,6].includes(bytes[25])&&!bytes.includes(Buffer.from('tRNS'))))throw new Error('Invalid weather icon: '+path+' (expected transparent 128–192px square PNG)');
  cityAssets['weather-'+key]='data:image/png;base64,'+bytes.toString('base64');
}
// Shared precipitation icon (white alpha artwork, tinted by the renderer).
const umbrellaPath='docs/assets/widget/umbrella-negative.png';
const umbrella=await readFile(new URL(umbrellaPath,root));
if(umbrella.length<33||umbrella.length>200000||umbrella.subarray(0,8).toString('hex')!=='89504e470d0a1a0a'||umbrella.toString('ascii',12,16)!=='IHDR'||umbrella.readUInt32BE(16)!==32||umbrella.readUInt32BE(20)!==32||![4,6].includes(umbrella[25]))throw new Error('Invalid umbrella PNG: '+umbrellaPath);
cityAssets['icon-umbrella']='data:image/png;base64,'+umbrella.toString('base64');
const output=new URL('src/pixel-assets.generated.js',root);
const generated='// Generated by scripts/prepare-assets.js. Do not edit.\nexport const pixelAssets = Object.freeze('+JSON.stringify(assets)+');\nexport const cityAssets = Object.freeze('+JSON.stringify(cityAssets)+');\n';
const existing=await readFile(output,'utf8').catch(error=>{if(error.code==='ENOENT')return null;throw error;});
if(existing!==generated){
  const temporary=new URL('src/pixel-assets.generated.js.tmp',root);
  await writeFile(temporary,generated);
  await rename(temporary,output);
}
console.log('Prepared '+Object.keys(assets).length+' Pixel assets and '+Object.keys(cityAssets).length+' City assets.');
