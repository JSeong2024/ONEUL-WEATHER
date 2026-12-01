// Final release-candidate source migration. Run after stages 3–6.
import {readFile,writeFile} from 'node:fs/promises';
const paths=['tests/release.test.js','docs/service.js','docs/index.html','docs/builder.js','package.json'];
const files=Object.fromEntries(await Promise.all(paths.map(async p=>[p,(await readFile(p,'utf8')).replace(/\r\n/g,'\n')])));
function rep(p,a,b){if(files[p].split(a).length!==2)throw Error('Expected unique anchor in '+p+': '+a);files[p]=files[p].replace(a,()=>b);}
rep(paths[0],"'weather','sprites','pixel','city','render-format'", "'weather','sprites','pixel','city-layers-manifest.generated','city-layers','city-layer-renderer','city-layer-loader','city','render-format'");
rep(paths[1],"export const serviceVersion='1.3.0';","export const serviceVersion='1.4.0';");
rep(paths[2],'<span class="version">v1.3.0</span>','<span class="version">v1.4.0</span>');
rep(paths[3],'./service.js?v=5','./service.js?v=140');
const pkg=JSON.parse(files['package.json']);if(pkg.version!=='1.3.0')throw Error('Expected v1.3.0 base');pkg.version='1.4.0';files['package.json']=JSON.stringify(pkg,null,2)+'\n';
for(const p of paths)await writeFile(p,files[p]);
console.log('v1.4.0 release candidate metadata and browser-bundle regression test updated.');
