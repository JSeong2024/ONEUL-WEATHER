import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,access} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseOptions} from '../src/options.js';
import krData from '../docs/locations/kr.json' with {type:'json'};
import {catalogRows,regionName} from '../docs/regions.js';
const docs=['README.md','docs/README.ko.md','docs/guide/parameters.md','docs/guide/parameters.ko.md','docs/guide/deployment.md','docs/guide/deployment.ko.md','.github/release-notes/v1.3.0.md','docs/locations/README.md'];
const regions=new Map(catalogRows(krData).map(r=>[r.code,{...r,name:regionName(r)}]));
const load=p=>readFile(new URL('../'+p,import.meta.url),'utf8');
const localLinks=s=>[...s.matchAll(/\]\(([^\s)]+)\)|href="([^"]+)"/g)].map(m=>m[1]??m[2]).filter(u=>!/^https?:|^#|^mailto:/.test(u));
test('bilingual documentation local links and documented widget URLs are valid',async()=>{
 for(const p of docs){
  const s=await load(p);
  for(const u of localLinks(s))await access(resolve(dirname(fileURLToPath(new URL('../'+p,import.meta.url))),decodeURIComponent(u.split('#')[0])));
  const urls=[...s.matchAll(/https:\/\/oneul-weather\.oneul\.workers\.dev\/weather\.svg\?[^\s"<)]+/g)].map(m=>m[0].replaceAll('&amp;','&'));
  for(const raw of urls)assert.doesNotThrow(()=>parseOptions(new URL(raw).searchParams,k=>regions.get(k)),p+' '+raw);
 }
});
test('URL references document every supported parameter and match across languages',async()=>{
 const names=['region','lat','lon','name','showName','lang','unit','theme','animated','images','style','scene','eclipse','layout','days','hours','dailyStyle','dailyMode','hourStyle','rainDisplay','bannerOutside','sections','motion','bg','fg','accent'];
 const [en,ko]=await Promise.all([load(docs[2]),load(docs[3])]);
 for(const n of names)for(const s of [en,ko])assert.ok(s.includes('<code>'+n+'</code>'),n);
 for(const p of docs.slice(0,2)){const s=await load(p);assert.ok(s.includes('align="center"'));assert.equal((s.match(/<details>/g)??[]).length,(s.match(/<\/details>/g)??[]).length);assert.ok(s.includes('bannerOutside=weather,metrics'));}
});
