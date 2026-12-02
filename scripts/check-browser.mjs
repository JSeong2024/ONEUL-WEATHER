// Real Chromium regression checks with deterministic fixture weather and local artwork.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {chromium} from 'playwright-core';

const root=resolve('docs'),types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp'};
const server=createServer(async(req,res)=>{
 try{
  const path=resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));
  const file=path===root?resolve(root,'index.html'):path;
  if(!file.startsWith(root+sep))throw Error('Invalid path');
  const data=await readFile(file);res.writeHead(200,{'content-type':types[extname(file)]??'application/octet-stream'});res.end(data);
 }catch{res.writeHead(404);res.end();}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const origin='http://127.0.0.1:'+server.address().port;
const days=Array.from({length:5},(_,i)=>({date:'2026-12-0'+(i+1),code:i%2?73:0,high:10-i,low:-3-i,rain:60,am:{code:0,rain:0},pm:{code:73,rain:100},sunrise:'07:30',sunset:'17:20'}));
const weather={temperature:8,apparent:6,humidity:50,wind:2,direction:90,uv:1,air:{pm10:20,pm25:10},sunrise:'07:30',sunset:'17:20',code:0,day:true,time:'2026-12-01T10:00',timezone:'Asia/Seoul',utcOffsetSeconds:32400,days,hours:Array.from({length:24},(_,i)=>({time:new Date(Date.UTC(2026,11,1,11+i)).toISOString().slice(0,16),code:i%2?73:0,day:i<6,temperature:8-i%5,rain:i%2?60:0})),kmaUsed:true};
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome'});
const context=await browser.newContext({viewport:{width:1440,height:1000},reducedMotion:'reduce',locale:'ko-KR',permissions:['clipboard-read','clipboard-write']});
const page=await context.newPage(),errors=[];
page.on('pageerror',err=>errors.push(String(err)));
let fail=false,requests=0,delay=0;
const catalogRequests=[],moduleRequests=[];
page.on('request',request=>{if(/\/admin-(picker|regions)\.js(?:\?|$)/.test(request.url()))moduleRequests.push(request.url());});
page.on('request',request=>{if(/\/locations\/.*\.json(?:\?|$)/.test(request.url()))catalogRequests.push(request.url());});
await page.route('https://oneul-weather.oneul.workers.dev/**',async route=>{
 if(!route.request().url().includes('/weather.json'))return route.abort();
 requests++;if(delay)await new Promise(resolve=>setTimeout(resolve,delay));
 if(fail)return route.fulfill({status:429,headers:{'access-control-allow-origin':'*'},body:'{}'});
 return route.fulfill({json:{weather,stale:false},headers:{'access-control-allow-origin':'*'}});
});
await page.route('https://raw.githubusercontent.com/JSeong2024/ONEUL-WEATHER/main/assets/**',async route=>{
 const path=route.request().url().split('/main/assets/')[1];
 try{await route.fulfill({body:await readFile(resolve('assets',path)),contentType:types[extname(path)]??'application/octet-stream',headers:{'access-control-allow-origin':'*'}});}
 catch{await route.fulfill({status:404,headers:{'access-control-allow-origin':'*'}});}
});
let searchCalls=0,labelCalls=0;
await page.route('https://geocoding-api.open-meteo.com/**',async route=>{
 const url=new URL(route.request().url()),q=url.searchParams.get('name'),country=url.searchParams.get('countryCode');
 if(url.pathname==='/v1/get'){
  labelCalls++;const lang=url.searchParams.get('language');
  assert.equal(url.searchParams.get('id'),'1816670');
  return route.fulfill({json:{id:1816670,name:lang==='ja'?'北京':lang==='ko'?'베이징':'Beijing',country_code:'CN',latitude:39.9,longitude:116.4},headers:{'access-control-allow-origin':'*'}});
 }
 searchCalls++;
 const places=q==='Hollywood'?[{name:'Hollywood',country_code:'US',country:'United States',admin1:'California',latitude:34.1,longitude:-118.3},{name:'Hollywood',country_code:'US',country:'United States',admin1:'Florida',latitude:26,longitude:-80.1}]:q==='Beijing'?[{id:1816670,name:'Beijing',country_code:'CN',country:'China',latitude:39.904,longitude:116.407}]:q==='Cherrapunji'?[{name:'Cherrapunji',country_code:'IN',country:'India',admin1:'Meghalaya',latitude:25.3,longitude:91.7}]:q==='London'?[{name:'London',country_code:'GB',country:'United Kingdom',latitude:51.507,longitude:-0.128},{name:'London',country_code:'CA',country:'Canada',latitude:42.983,longitude:-81.233}]:[];
 await route.fulfill({json:{results:places.filter(p=>!country||p.country_code===country)},headers:{'access-control-allow-origin':'*'}});
});
// No external network is needed; astronomy's built-in offline fallback is used.
await page.route('https://unpkg.com/**',route=>route.abort());
const widget=page.locator('#widget-preview svg.deployed-weather');
const visible=async()=>{await widget.waitFor({state:'visible'});await page.waitForFunction(()=>!document.querySelector('#widget-preview').hasAttribute('aria-busy'));};
const tab=id=>page.locator('#tab-'+id).click();
const state=async selector=>page.locator(selector).count();
try{
 await page.goto(origin+'/?ui=ko');
 await visible();
 assert.equal(catalogRequests.length,0,'Initial view must not load administrative catalogs');
 assert.equal(moduleRequests.length,0,'Initial view must not load detailed administrative modules');
 assert.equal(await page.locator('#banner-toggle').isVisible(),false);
 const basicTab=page.locator('#tab-basic');await basicTab.focus();await basicTab.press('ArrowRight');assert.equal(await basicTab.getAttribute('aria-selected'),'true');
 await basicTab.press('ArrowDown');assert.equal(await page.locator('#tab-info').getAttribute('aria-selected'),'true');
 await page.locator('#tab-info').press('Home');assert.equal(await basicTab.getAttribute('aria-selected'),'true');
 assert.equal(await page.locator('[data-copy-format]').allTextContents().then(a=>a.every(s=>s.trim()==='복사')),true);
 const search=page.locator('#location-search'),country=page.locator('#country-filter');
 const countryInput=page.locator('#country-filter-picker'),filterToggle=page.locator('#search-filter-toggle'),filterPanel=page.locator('#search-filter-panel'),countryTag=page.locator('#search-country-tag');
 assert.equal(await search.inputValue(),'');assert.equal(await search.getAttribute('placeholder'),'검색할 지역을 입력해 주세요.');
 assert.equal(await filterPanel.isVisible(),false);assert.equal(await countryTag.isVisible(),false);
 const initialRequests=requests,initialSearches=searchCalls,initialEmbed=await page.locator('#embed-markdown').inputValue();
 async function chooseCountry(code){
  const name=await country.locator('option').evaluateAll((options,code)=>options.find(o=>o.value===code).textContent,code);
  await filterToggle.click();await countryInput.fill(name);
  await page.locator('#country-filter-options [role="option"]').filter({hasText:name}).first().click();
  assert.equal(await country.inputValue(),code);
  assert.equal(await filterPanel.isVisible(),false);assert.equal(await countryTag.isVisible(),Boolean(code));
 }
 await filterToggle.click();
 await countryInput.dispatchEvent('compositionstart');
 await countryInput.fill('미');await countryInput.dispatchEvent('compositionend',{data:'미'});
 const matching=await page.locator('#country-filter-options [role="option"]').allTextContents();
 assert.ok(matching.includes('미국'));assert.ok(matching.every(name=>name.startsWith('미')));
 await countryInput.press('Escape');assert.equal(await country.inputValue(),'');assert.equal(await filterPanel.isVisible(),false);
 await chooseCountry('US');assert.equal(await countryTag.innerText().then(s=>s.includes('미국')),true);
 await page.locator('#clear-country-filter').click();assert.equal(await country.inputValue(),'');assert.equal(await countryTag.isVisible(),false);
 assert.equal(await search.inputValue(),'');assert.equal(requests,initialRequests);assert.equal(searchCalls,initialSearches);assert.equal(await page.locator('#embed-markdown').inputValue(),initialEmbed);
 const coordinateDisclosure=page.locator('details').filter({has:page.locator('#coordinate-form')});
 await coordinateDisclosure.locator('summary').click();
 await page.locator('#lat').fill('35.69');await page.locator('#lon').fill('139.69');
 await page.locator('#coordinate-form button[type="submit"]').click();await visible();
 assert.match(await page.locator('#embed-markdown').inputValue(),/lat=35\.69&lon=139\.69/);
 assert.equal(catalogRequests.length,0,'An overseas coordinate must not load a Korean catalog');
 await coordinateDisclosure.locator('summary').click();
 await page.locator('#regional-options summary').click();
 const adminCountry=page.locator('#admin-country'),adminCountryInput=page.locator('#admin-country-picker');
 await adminCountryInput.waitFor({state:'visible'});
 assert.equal(moduleRequests.length,2);
 async function chooseAdminCountry(code){
  const name=await adminCountry.locator('option').evaluateAll((options,code)=>options.find(o=>o.value===code).textContent,code);
  await adminCountryInput.click();await adminCountryInput.fill(name);
  await page.locator('#admin-country-options [role="option"]').filter({hasText:name}).click();
  await page.locator('#admin-level-0-picker').waitFor({state:'visible'});
 }
 assert.equal(await adminCountry.inputValue(),'');
 assert.deepEqual(await adminCountry.locator('option').evaluateAll(options=>options.map(o=>o.value)),['','KR','JP']);
 assert.equal(catalogRequests.length,0);
 const jpDraft=await page.locator('#embed-markdown').inputValue(),jpWeather=requests,jpSearch=searchCalls;
 await chooseAdminCountry('JP');
 assert.equal(catalogRequests.length,1);assert.match(catalogRequests[0],/\/jp\/index\.json$/);
 const jpPref=page.locator('#admin-level-0-picker');
 await jpPref.click();await jpPref.fill('도쿄');
 await page.locator('#admin-level-0-options [role="option"]').filter({hasText:'도쿄'}).click();
 const jpCity=page.locator('#admin-level-1-picker');
 await jpCity.waitFor({state:'visible'});await jpCity.click();
 await jpCity.dispatchEvent('compositionstart');await jpCity.fill('新宿');await jpCity.dispatchEvent('compositionend',{data:'新宿'});
 await page.locator('#admin-level-1-options [role="option"]').filter({hasText:'신주쿠구'}).click();
 assert.equal(requests,jpWeather);assert.equal(searchCalls,jpSearch);
 assert.equal(await page.locator('#embed-markdown').inputValue(),jpDraft);
 assert.equal(catalogRequests.length,2);assert.match(catalogRequests[1],/\/jp\/13\.json$/);
 await page.locator('#apply-admin').click();await visible();
 const jpEmbed=await page.locator('#embed-markdown').inputValue();
 assert.match(jpEmbed,/lat=35\.694&lon=139\.703/);assert.doesNotMatch(jpEmbed,/region=/);
 assert.equal(await search.inputValue(),'도쿄 · 신주쿠구');
 await page.locator('#language').selectOption('en');await visible();
 assert.equal(await page.locator('#widget-preview [data-location-name]').textContent(),'Tokyo · Shinjuku');
 await page.locator('#language').selectOption('ja');await visible();
 assert.equal(await page.locator('#widget-preview [data-location-name]').textContent(),'東京都 · 新宿区');
 await page.locator('#language').selectOption('ko');await visible();
 await page.locator('#regional-options summary').click();
 await chooseAdminCountry('KR');
 assert.equal(await adminCountry.inputValue(),'KR');
 assert.equal(catalogRequests.length,3);assert.match(catalogRequests[2],/\/locations\/kr\.json$/);
 const provinceInput=page.locator('#admin-level-0-picker');
 const beforeFilter=requests, beforeFilterSearch=searchCalls;
 await provinceInput.click();await provinceInput.fill('충');
 const provinces=await page.locator('#admin-level-0-options [role="option"]').allTextContents();
 assert.ok(provinces.length>=2&&provinces.every(name=>name.startsWith('충')));
 await provinceInput.press('Escape');
 assert.equal(requests,beforeFilter);assert.equal(searchCalls,beforeFilterSearch);
 const priorEmbed=await page.locator('#embed-markdown').inputValue();
 await provinceInput.click();await provinceInput.fill('충청북도');
 await page.locator('#admin-level-0-options [role="option"]').click();
 const districtInput=page.locator('#admin-level-1-picker');
 await districtInput.waitFor({state:'visible'});await districtInput.click();await districtInput.fill('서');
 await page.locator('#admin-level-1-options [role="option"]').filter({hasText:'청주시 서원구'}).click();
 assert.equal(requests,beforeFilter);assert.equal(searchCalls,beforeFilterSearch);
 assert.equal(await page.locator('#embed-markdown').inputValue(),priorEmbed);
 await page.locator('#regional-options summary').click();
 assert.equal(await page.locator('#embed-markdown').inputValue(),priorEmbed);
 await page.locator('#regional-options summary').click();
 await chooseAdminCountry('KR');await provinceInput.click();await provinceInput.fill('충청북도');
 await page.locator('#admin-level-0-options [role="option"]').click();
 await districtInput.waitFor({state:'visible'});await districtInput.click();await districtInput.fill('서');
 await page.locator('#admin-level-1-options [role="option"]').filter({hasText:'청주시 서원구'}).click();
 await page.locator('#apply-admin').click();await visible();
 assert.match(await page.locator('#embed-markdown').inputValue(),/region=4311200000/);
 assert.equal(await country.inputValue(),'');assert.equal(await page.locator('#regional-options').evaluate(n=>n.open),false);
 const startRequests=requests;
 await chooseCountry('IN');await search.fill('체라푼지');
 await page.locator('#location-results [role="option"]').first().waitFor({state:'visible'});
 assert.equal(requests,startRequests,'Search must not request weather before selection');
 await search.press('ArrowDown');await search.press('Enter');await visible();
 assert.equal(await search.inputValue(),'Meghalaya · Cherrapunji');assert.ok(requests>startRequests);
 const beforeChina=requests,chinaEmbed=await page.locator('#embed-markdown').inputValue(),chinaCatalogs=catalogRequests.length;
 await chooseCountry('CN');await search.fill('베이징');
 await page.locator('#location-results [role="option"]').filter({hasText:'Beijing'}).waitFor({state:'visible'});
 assert.equal(requests,beforeChina);assert.equal(await page.locator('#embed-markdown').inputValue(),chinaEmbed);
 await search.press('ArrowDown');await search.press('Enter');await visible();
 assert.match(await page.locator('#embed-markdown').inputValue(),/lat=39\.904&lon=116\.407/);
 assert.doesNotMatch(await page.locator('#embed-markdown').inputValue(),/region=/);
 assert.equal(catalogRequests.length,chinaCatalogs);
 const chinaWeather=requests,chinaSearch=searchCalls,chinaLabels=labelCalls;
 await page.locator('#language').selectOption('ja');
 await page.waitForFunction(()=>document.querySelector('#widget-preview').shadowRoot.querySelector('[data-location-name]')?.textContent?.endsWith('北京'));
 await visible();
 assert.equal(requests,chinaWeather);assert.equal(searchCalls,chinaSearch);assert.equal(labelCalls,chinaLabels+1);
 assert.match(await search.inputValue(),/Beijing/);
 await page.locator('#page-language').selectOption('ja');
 await page.waitForFunction(()=>document.querySelector('#location-search').value.endsWith('北京'));
 assert.equal(labelCalls,chinaLabels+1);
 assert.equal(requests,chinaWeather);
 await page.locator('#page-language').selectOption('ko');
 await page.locator('#language').selectOption('ko');await visible();
 assert.equal(requests,chinaWeather);assert.equal(labelCalls,chinaLabels+1);
 await page.locator('#regional-options summary').click();
 await page.waitForFunction(()=>document.querySelector('#admin-country').value===''&&!document.querySelector('#admin-level-0-picker'));
 assert.equal(await adminCountry.inputValue(),'');assert.equal(await page.locator('#admin-level-0-picker').count(),0);
 assert.deepEqual(await adminCountry.locator('option').evaluateAll(options=>options.map(o=>o.value)),['','KR','JP']);
 await page.locator('#regional-options summary').click();
 await chooseCountry('KR');await search.fill('서원구');
 await page.locator('#location-results [role="option"]').first().waitFor({state:'visible'});
 await search.press('ArrowDown');await search.press('Enter');await visible();
 assert.match(await page.locator('#embed-markdown').inputValue(),/region=4311200000/);
 await chooseCountry('CA');await search.fill('London');
 await page.locator('#location-results [role="option"]').first().waitFor({state:'visible'});
 assert.equal(await page.locator('#location-results [role="option"]').count(),1);
 assert.match(await page.locator('#location-results').innerText(),/Canada/);
 await search.press('Escape');assert.match(await search.inputValue(),/서원구/);
 await chooseCountry('US');await search.fill('Hollywood');
 await page.locator('#location-results [role="option"]').nth(1).waitFor({state:'visible'});
 await page.locator('#location-results [role="option"]').filter({hasText:'Florida'}).click();await visible();
 assert.equal(await search.inputValue(),'Florida · Hollywood');
 const nameMode=page.locator('#show-name');
 await tab('info');await nameMode.selectOption('simple');await visible();
 assert.equal(await page.locator('#widget-preview [data-location-name]').textContent(),'Hollywood');
 await nameMode.selectOption('full');await visible();
 assert.match(await page.locator('#widget-preview [data-location-name]').textContent(),/Florida · Hollywood$/);
 await nameMode.selectOption('none');await visible();
 assert.equal(await page.locator('#widget-preview [data-location-name]').count(),0);
 await nameMode.selectOption('standard');await visible();
 assert.equal(await page.locator('#widget-preview [data-location-name]').textContent(),'Florida · Hollywood');
 await tab('basic');await search.fill('Hollywood');
 await page.locator('#location-results [role="option"]').filter({hasText:'California'}).click();await visible();
 assert.equal(await page.locator('#widget-preview [data-location-name]').textContent(),'California · Hollywood');
 await chooseCountry('');assert.ok(searchCalls>0);
 const original=await widget.getAttribute('viewBox');
 await tab('info');
 await page.locator('#show-metrics').uncheck();
 assert.equal(await widget.isVisible(),true,'Previous SVG must stay visible during update');
 await visible();
 assert.equal(await state('#widget-preview [data-banner-group="metrics"]'),1);
 assert.equal(await state('#widget-preview [data-metric]'),0);

 await page.locator('#show-metrics').check();await visible();
 assert.ok(await state('#widget-preview [data-metric]')>0);

 await page.locator('#show-summary').uncheck();await visible();
 assert.equal(await state('#widget-preview [data-banner-group="metrics"]'),0);
 assert.ok(await state('#widget-preview [data-metric]')>0);

 await page.locator('#show-summary').check();await visible();
 assert.equal(await state('#widget-preview [data-banner-group="metrics"]'),1);
 await page.locator('#days').selectOption('5');await tab('advanced');await visible();
 assert.ok(await page.locator('[data-forecast-select="daily-style"][data-value="summary"]').isDisabled());
 assert.equal(await page.locator('[data-forecast-select="daily-style"][data-value="cards"]').getAttribute('aria-pressed'),'true');
 await page.locator('[data-forecast-select="daily-style"][data-value="flow"]').click();
 await page.locator('#daily-mode').selectOption('split');await visible();
 assert.equal(await page.locator('#widget-preview [data-section="daily-forecast"]').getAttribute('data-daily-mode'),'split');
 for(let mask=0;mask<8;mask++){
   for(const [i,k] of ['name','weather','metrics'].entries())await page.locator('#banner-outside input[value="'+k+'"]').setChecked(Boolean(mask&(1<<i)));
   await visible();
   for(const [i,k] of ['name','weather','metrics'].entries())assert.equal(await page.locator('#widget-preview [data-banner-group="'+k+'"]').getAttribute('data-placement'),mask&(1<<i)?'outside':'inside');
 }
 await tab('info');await page.locator('#days').selectOption('0');await page.locator('#hours').selectOption('0');await tab('advanced');await visible();
 assert.ok(await page.locator('#daily-mode').isDisabled());assert.ok(await page.locator('#rain-display').isDisabled());assert.ok(await page.locator('[data-forecast-select="hour-style"][data-value="flow"]').isDisabled());
 await tab('basic');await page.locator('[data-style="classic"]').click();await tab('advanced');await visible();
 assert.ok(await page.locator('#banner-outside input[value="weather"]').isDisabled());
 const icon=page.locator('#widget-preview [data-weather-tooltip]').first();await icon.focus();assert.equal(await page.locator('#weather-tooltip').evaluate(n=>n.classList.contains('visible')),true);
 await page.keyboard.press('Escape');assert.equal(await page.locator('#weather-tooltip').evaluate(n=>n.classList.contains('visible')),false);
 // Failure after a successful preview must preserve its SVG.
 const prior=await widget.getAttribute('viewBox');fail=true;delay=350;
 await page.locator('#refresh').click();assert.ok(await widget.isVisible());await visible();
 assert.equal(await widget.getAttribute('viewBox'),prior);assert.match(await page.locator('#preview-status').innerText(),/이전 미리보기/);
 fail=false;delay=0;
 await page.locator('#refresh').click();await visible();
 await tab('embed');await page.locator('[data-copy-format="markdown"]').click();
 await page.waitForFunction(()=>document.querySelector('#embed-feedback').textContent==='복사 완료');
 assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),await page.locator('#embed-markdown').inputValue());
 for(const lang of ['ko','en','ja']){
   await page.locator('#page-language').selectOption(lang);
   assert.equal(await search.getAttribute('placeholder'),{ko:'검색할 지역을 입력해 주세요.',en:'Enter a location.',ja:'地域名を入力してください。'}[lang]);
   const expected={ko:'복사',en:'Copy',ja:'コピー'}[lang];
   assert.ok((await page.locator('[data-copy-format]').allTextContents()).every(s=>s.trim()===expected));
   for(const width of [320,360,390,430,610,768,1024,1440]){
    await page.setViewportSize({width,height:900});
    for(const id of ['basic','info','advanced','embed']){
      await tab(id);
      const bounds=await page.evaluate(()=>({width:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth,actions:document.querySelector('.preview-actions').getBoundingClientRect().width,preview:document.querySelector('#widget-preview').getBoundingClientRect().width}));
      assert.ok(bounds.scroll<=bounds.width+1,lang+' '+width+' '+id+' horizontal overflow '+JSON.stringify(bounds));
      assert.ok(Math.abs(bounds.actions-bounds.preview)<1,lang+' '+width+' preview alignment');
    }
   }
 }
 await page.setViewportSize({width:390,height:900});await page.locator('#tab-basic').focus();await page.locator('#tab-basic').press('ArrowRight');assert.equal(await page.locator('#tab-info').getAttribute('aria-selected'),'true');
 await page.emulateMedia({reducedMotion:'no-preference'});await page.locator('#banner-toggle').waitFor({state:'visible'});await page.locator('#banner-toggle').click();assert.equal(await page.locator('#banner-toggle').getAttribute('aria-pressed'),'true');
 await page.locator('#banner-toggle').click();assert.equal(await page.locator('#banner-toggle').getAttribute('aria-pressed'),'false');
 await page.emulateMedia({reducedMotion:'reduce'});await visible();assert.equal(await page.locator('#banner-toggle').isVisible(),false);
 assert.deepEqual(errors,[]);
 assert.equal(catalogRequests.length,3,'Only selected Japan chunks and the Korean catalog may load');
 console.log('Chromium: 96 responsive tab/language/viewport combinations passed; 8 banner placements, disabled controls, copy, tooltip and retained preview passed. Worker fixture requests:',requests,'initial viewBox:',original);
}finally{await context.close();await browser.close();await new Promise(resolve=>server.close(resolve));}
