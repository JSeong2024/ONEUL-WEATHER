import {chromium} from 'playwright-core';
import {performance} from 'node:perf_hooks';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const expected=process.argv[2];
const expectedBuilder=expected?(await readFile(new URL('../docs/index.html',import.meta.url),'utf8')).match(/src="(builder\.js\?v=\d+)"/)?.[1]:null;
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH});
const samples=[];
try{
 for(let i=0;i<3;i++){
  const context=await browser.newContext({viewport:{width:1440,height:1000},reducedMotion:'reduce',locale:'ko-KR'});
  try{
   const page=await context.newPage(),session=await context.newCDPSession(page);
   await session.send('Network.enable');await session.send('Network.setCacheDisabled',{cacheDisabled:true});
   const requests=new Map();let started=0,finished=0,failed=0,encodedBytes=0;
   session.on('Network.requestWillBeSent',e=>{if(!/^https?:\/\//.test(e.request.url))return;started++;requests.set(e.requestId,{url:e.request.url});});
   session.on('Network.responseReceived',e=>{const item=requests.get(e.requestId);if(item)item.status=e.response.status;});
   session.on('Network.loadingFinished',e=>{if(requests.has(e.requestId)){finished++;encodedBytes+=e.encodedDataLength;}});
   session.on('Network.loadingFailed',e=>{const item=requests.get(e.requestId);if(item){failed++;item.error=e.errorText;}});
   const start=performance.now();let previewReady=false;
   try{
    const response=await page.goto('https://jseong2024.github.io/ONEUL-WEATHER/?ui=ko',{waitUntil:'domcontentloaded',timeout:30000});
    if(!response?.ok())throw Error('Pages HTTP '+response?.status());
    await page.locator('#widget-preview svg.deployed-weather').waitFor({state:'visible',timeout:45000});
    await page.waitForFunction(()=>!document.querySelector('#widget-preview').hasAttribute('aria-busy'),{},{timeout:10000});
    if(expected){
     assert.equal(await page.locator('.version').textContent(),'v'+expected);
     assert.equal(await page.locator('script[type=module][src^="builder.js"]').getAttribute('src'),expectedBuilder);
     const worker= [...requests.values()].filter(x=>x.url.includes('oneul-weather.oneul.workers.dev/weather.json'));
     assert.equal(worker.length,1,'Expected one Worker weather request');assert.equal(worker[0].status,200);
     assert.equal([...requests.values()].filter(x=>/open-meteo\.com\//.test(x.url)).length,0,'Unexpected direct weather fallback');
     assert.equal([...requests.values()].filter(x=>/\/locations\/.*\.json(?:\?|$)/.test(x.url)).length,0);
    }
    previewReady=true;
   }finally{
    const urls=[...requests.values()],elapsedMs=Math.round(performance.now()-start);
    const s={previewReady,elapsedMs,started,finished,failed,encodedBytes,adminModuleRequests:urls.filter(x=>/\/admin-(picker|regions)\.js(?:\?|$)/.test(x.url)),regionRequests:urls.filter(x=>/\/locations\/.*\.json(?:\?|$)/.test(x.url)),workerRequests:urls.filter(x=>x.url.includes('oneul-weather.oneul.workers.dev/')),upstream:urls.filter(x=>/open-meteo\.com\//.test(x.url)),builder:urls.find(x=>/\/builder\.js\?/.test(x.url))?.url,failedRequests:urls.filter(x=>x.error||x.status>=400)};
    samples.push(s);console.log('PAGES_SAMPLE '+JSON.stringify(s));
   }
  }finally{await context.close();}
 }
}finally{await browser.close();}
const median=k=>samples.map(s=>s[k]).sort((a,b)=>a-b)[1];
console.log('PAGES_MEDIAN '+JSON.stringify({elapsedMs:median('elapsedMs'),started:median('started'),encodedBytes:median('encodedBytes'),failed:median('failed')}));
