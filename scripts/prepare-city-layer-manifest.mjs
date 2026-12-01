import {readFile,writeFile,access} from 'node:fs/promises';
const root=new URL('../',import.meta.url);
const manifest=JSON.parse(await readFile(new URL('assets/city/layers/manifest.json',root),'utf8'));
for(const [key,path] of Object.entries(manifest.assets)){
 if(!/^assets\/city\/layers\/(sky|landscape\/(summer|winter))\/[a-z0-9_-]+\.webp$/.test(path)||!path.endsWith('/'+key+'.webp'))throw new Error('Invalid layer: '+key);
 await access(new URL(path,root));
}
const target=new URL('src/city-layers-manifest.generated.js',root);
const generated='// Generated from assets/city/layers/manifest.json.\nexport default '+JSON.stringify(manifest,null,2)+';\n';
if(process.argv.includes('--check')){if((await readFile(target,'utf8')).replace(/\r?\n/g,"\n")!==generated)throw new Error('Layer manifest out of date');}else await writeFile(target,generated);
console.log('Verified '+Object.keys(manifest.assets).length+' layer assets.');
