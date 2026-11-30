import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const read=name=>readFile(new URL('../docs/'+name,import.meta.url),'utf8');
test('configurator exposes four distinct tabs and keeps all copy labels uniform',async()=>{
 const [html,translations]=await Promise.all([read('index.html'),read('translations.js')]);
 assert.deepEqual([...html.matchAll(/id="tab-([^"]+)" role="tab"/g)].map(m=>m[1]),['basic','info','advanced','embed']);
 assert.match(html,/<section id="advanced" role="tabpanel" aria-labelledby="tab-advanced" hidden>/);
 const info=html.slice(html.indexOf('<section id="info"'),html.indexOf('<section id="advanced"'));
 assert.doesNotMatch(info,/id="banner-outside"|id="daily-style"|id="motion-controls"/);
 assert.equal([...html.matchAll(/data-copy-format="[^"]+"/g)].length,3);
 assert.equal([...html.matchAll(/data-i18n="copy">복사</g)].length,3);
 assert.match(translations,/copy: \["복사","Copy","コピー"\]/);
});
test('forecast cards cover every supported style and preview retains its previous content',async()=>{
 const [html,builder,css]=await Promise.all([read('index.html'),read('builder.js'),read('style.css')]);
 for(const [id,values] of [['daily-style',['summary','cards','horizon','range','flow']],['hour-style',['default','cards','flow']]]){
  assert.deepEqual([...html.matchAll(new RegExp('data-forecast-select="'+id+'" data-value="([^"]+)"','g'))].map(m=>m[1]),values);
 }
 const queue=builder.slice(builder.indexOf('function queuePreview'),builder.indexOf('function updateSettings'));
 assert.doesNotMatch(queue,/replaceChildren|preview.hidden\s*=\s*true/);
 assert.match(builder,/revision!==previewRevision/);
 assert.match(builder,/previewRetained/);assert.match(builder,/focusin/);
 assert.match(css,/repeat\(4, minmax\(0, 1fr\)\)/);
});
