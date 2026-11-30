// Keep the selected locality and its parent distinct. No reverse geocoding or guessed translations.
import {coordinateLabel,displayName} from './location.js?v=9';
import {koreanLocalizedParts} from './korean-names.js?v=1';
const clean=value=>displayName(value);
const identity=value=>value.normalize('NFKC').toLocaleLowerCase().replace(/[\s·.,]/gu,'');
function distinct(parts){
 const seen=new Set(),out=[];
 for(const value of parts){const name=clean(value);const key=identity(name);if(key&&!seen.has(key)){seen.add(key);out.push(name);}}
 return out;
}
function countryName(place,lang){
 const code=place.countryCode;
 if(code)try{return new Intl.DisplayNames([lang],{type:'region',fallback:'none'}).of(code)||clean(place.countryName);}catch{}
 return clean(place.countryName);
}
// Preserve all selected components within the existing Worker name limit.
// Shorten the longest component first, rather than cutting off the locality at the end.
export function fitPlaceParts(parts){
 const names=distinct(parts),chars=names.map(x=>[...x]),lengths=chars.map(x=>x.length);
 let total=lengths.reduce((a,b)=>a+b,0)+Math.max(0,names.length-1)*3;
 while(total>48){
  let i=0;for(let j=1;j<lengths.length;j++)if(lengths[j]>lengths[i])i=j;
  if(lengths[i]<=2)break;lengths[i]--;total--;
 }
 return chars.map((x,i)=>lengths[i]<x.length?x.slice(0,lengths[i]-1).join('')+'…':x.join('')).join(' · ');
}
function koreanParts(row){
 const province=row.province==='세종특별자치시'?'세종시':row.province;
 const district=row.district??'',m=district.match(/^(.+?시)\s*(.+구)$/u);
 const city=m?.[1]||district,area=m?.[2]||district;
 const leaf=row.town||area||province;
 const parent=row.town?(district||province):(m?city:province);
 return {leaf,parent,province,city};
}
export function placeName(place,lang,mode='standard'){
 if(mode==='none')mode='standard';
 const country=countryName(place,lang);
 if(place.labelParts){
  const parts=place.labelParts[lang]||place.labelParts.ko;
  return fitPlaceParts(mode==='simple'?[parts.leaf]:mode==='full'?[country,parts.parent,parts.leaf]:[parts.parent,parts.leaf]);
 }
 if(place.regionRow){
  const {leaf,parent,province,city}=koreanLocalizedParts(place.regionRow,lang,koreanParts(place.regionRow));
  return fitPlaceParts(mode==='simple'?[leaf]:mode==='full'?[country||countryName({countryCode:'KR'},lang),province,city,parent,leaf]:[parent,leaf]);
 }
 if(place.adminPath?.length){
  const parts=place.adminPath.map(names=>clean(names[lang]||names.local||names.en));
  const leaf=parts.at(-1),parent=parts.at(-2)||country;
  return fitPlaceParts(mode==='simple'?[leaf]:mode==='full'?[country,...parts]:[parent,leaf]);
 }
 const provider=place.providerNames?.[lang];
 const leaf=clean(place.labels?.[lang]||provider?.name||place.name);
 if(!leaf)return coordinateLabel(place);
 // Prefer the first-level administrative area (state/province). If it matches
 // the locality, use the country rather than a smaller subordinate area.
 const admin=distinct(provider?.adminAreas??place.adminAreas??[]);
 const parent=admin[0]&&identity(admin[0])!==identity(leaf)?admin[0]:country;
 return fitPlaceParts(mode==='simple'?[leaf]:mode==='full'?[country,parent,leaf]:[parent,leaf]);
}
