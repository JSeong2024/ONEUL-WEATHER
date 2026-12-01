import {mkdir,readFile,writeFile,rm} from 'node:fs/promises';
import {dirname,resolve} from 'node:path';
import {cityLayerFiles} from '../src/city-layers.js';
import {validCityLayerBytes} from '../src/city-layer-loader.js';
const root=resolve('dist/worker-assets');
await rm(root,{recursive:true,force:true});
let total=0;
for(const [key,path] of Object.entries(cityLayerFiles)){
 const bytes=await readFile(path);
 if(!validCityLayerBytes(bytes,key))throw Error('Invalid WebP: '+path);
 const dest=resolve(root,path);if(!dest.startsWith(root+'/')&&!dest.startsWith(root+'\\'))throw Error('Invalid path');
 await mkdir(dirname(dest),{recursive:true});await writeFile(dest,bytes);total+=bytes.length;
}
console.log(`Static layers: ${Object.keys(cityLayerFiles).length}, ${total} bytes`);
