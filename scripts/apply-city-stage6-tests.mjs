// Update only assertions whose intended contract changed; fail closed if source differs.
import {readFile,writeFile} from 'node:fs/promises';
const path='tests/preview.test.js';let s=(await readFile(path,'utf8')).replace(/\r\n/g,'\n');
function rep(a,b){if(s.split(a).length!==2)throw Error('Expected unique test anchor: '+a);s=s.replace(a,()=>b);}
rep('   artwork.push(url);','   artwork.push(String(url));\n   const path=new URL(url).pathname.split(\'/assets/\')[1];\n   if(path.startsWith(\'city/layers/\'))return new Response(await readFile(new URL(\'../assets/\'+path,import.meta.url)));');
rep(" assert.deepEqual(artwork.map(url=>url.split('/').pop()),['07_snow-night.webp']);"," assert.deepEqual(artwork.filter(url=>!url.includes('/layers/')).map(url=>url.split('/').pop()),['07_snow-night.webp']);\n assert.equal(artwork.filter(url=>url.includes('/layers/')).length,2);");
rep('   assert.match(svg,/data-style="city" data-background="snow-night"/);','   assert.match(svg,/data-style="city" data-background="snow-night"/);\n   assert.match(svg,/data-city-renderer="layered"/);');
rep(" assert.deepEqual(requests,['city/backgrounds/00_clear-day.webp','city/eclipse/solar-diamond.png']);"," assert.deepEqual(requests.filter(path=>!path.includes('/layers/')),['city/backgrounds/00_clear-day.webp','city/eclipse/solar-diamond.png']);\n assert.equal(requests.filter(path=>path.includes('/layers/')).length,2);");
rep('   for(const code of [2,3]){','   for(const code of [1,2,3]){');
rep("     assert.deepEqual(artwork,['cloud-wispy-'+variant,'cloud-soft-'+variant]);","     const pair=['cloud-wispy-'+variant,'cloud-soft-'+variant];\n     assert.deepEqual(artwork,code===1?pair:code===2?[...pair,...pair]:[]);");
rep(" assert.deepEqual(requested,['city/backgrounds/04_rain-day.webp','city/effects/lightning.webp']);"," assert.deepEqual(requested.filter(path=>!path.includes('/layers/')),['city/backgrounds/04_rain-day.webp','city/effects/lightning.webp']);\n assert.equal(requested.filter(path=>path.includes('/layers/')).length,2);");
rep(' assert.equal(requested.length,2);',' assert.equal(requested.length,4);');
rep("assert.deepEqual(effects,code===0?[]:['city/effects/cloud-soft-'+variant+'.webp','city/effects/cloud-wispy-'+variant+'.webp']);","assert.deepEqual(effects,code===0||code===3?[]:['city/effects/cloud-soft-'+variant+'.webp','city/effects/cloud-wispy-'+variant+'.webp']);");
rep("assert.equal(svg.includes('data-city-effect=\"clouds\"'),code!==0);","assert.equal(svg.includes('data-city-effect=\"clouds\"'),code===1||code===2);");
await writeFile(path,s);console.log('Updated intentional City behavior assertions; run full npm test.');
