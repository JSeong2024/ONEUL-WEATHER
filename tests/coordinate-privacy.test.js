import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const notice="Coordinates specify the region for weather queries. Generated widget URLs may be public. Avoid entering your home address or other locations that could identify you.";
const translations={"en":"Coordinates specify the region for weather queries. Generated widget URLs may be public. Avoid entering your home address or other locations that could identify you.","ko":"입력한 좌표는 기상 정보의 조회 대상 지역을 지정하는 데 사용됩니다. 생성된 위젯 URL은 외부에 공개될 수 있으므로 자택 등 개인을 식별할 수 있는 위치의 입력은 권장하지 않습니다.","ja":"入力した座標は天気情報を取得する地域の指定に使用されます。生成したウィジェットのURLは公開される場合があるため、自宅など個人を特定できる場所の入力は推奨しません。"};

test('coordinate privacy notice is visible and associated with both inputs',async()=>{
  const html=await readFile(new URL('../docs/index.html',import.meta.url),'utf8');
  const section=html.slice(html.indexOf('<section aria-labelledby="coordinate-title"'),html.indexOf('</section>',html.indexOf('<section aria-labelledby="coordinate-title"')));
  assert.ok(section.includes(notice));
  assert.match(section,/<p class="hint" id="coordinate-privacy-notice">/);
  for(const id of ['lat','lon'])assert.match(section,new RegExp('id="'+id+'" aria-describedby="coordinate-privacy-notice" type="number"'));
});
test('coordinate privacy notice is translated for all supported interface languages',async()=>{
  const previous=Object.getOwnPropertyDescriptor(globalThis,'location');
  try{
    for(const [lang,expected] of Object.entries(translations)){
      Object.defineProperty(globalThis,'location',{value:{search:'?ui='+lang},configurable:true});
      const module=await import('../docs/i18n.js?coordinate-notice='+lang);
      assert.equal(module.language,lang);
      assert.equal(module.t(notice),expected);
    }
  }finally{
    if(previous)Object.defineProperty(globalThis,'location',previous);else delete globalThis.location;
  }
});
