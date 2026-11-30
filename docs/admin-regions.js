import {loadKoreanRegions,nearestKoreanRegion,regionName} from './regions.js';

// Only countries with an installed, verified catalog are enabled.
const level=(key,ko,en,ja)=>Object.freeze({key,labels:Object.freeze({ko,en,ja})});
export const adminCountries=Object.freeze({
  KR:Object.freeze({code:'KR',available:true,levels:Object.freeze([
    level('province','시·도','Province','広域自治体'),
    level('district','시·군·구','City / district','市・郡・区'),
    level('town','읍·면·동','Town / neighborhood','邑・面・洞')
  ])}),
  JP:Object.freeze({code:'JP',available:true,levels:Object.freeze([
    level('prefecture','도도부현','Prefecture','都道府県'),
    level('municipality','시·구·정·촌','Municipality','市区町村'),
    level('subdivision','하위 구역','Subdivision','下位区分')
  ])})
});
export const availableAdminCountries=()=>Object.values(adminCountries).filter(c=>c.available);
const validCountry=code=>typeof code==='string'&&/^[A-Z]{2}$/.test(code);
const validId=(country,id)=>typeof id==='string'&&id.startsWith(country+':')&&id.slice(3)!=='index'&&/^[A-Za-z0-9_-]{1,96}$/.test(id.slice(3));
const validText=value=>typeof value==='string'&&value.trim().length>0;
const validPoint=p=>p&&Number.isFinite(p.lat)&&Number.isFinite(p.lon)&&Math.abs(p.lat)<=90&&Math.abs(p.lon)<=180;
const sourceValid=s=>s&&['id','version','url','license'].every(k=>validText(s[k]))&&/^https:\/\//.test(s.url);

// Each chunk contains the immediate children of one parent, never a national dump.
export function readAdminChunk(data,country,parentId=null){
  if(!validCountry(country)||parentId!==null&&!validId(country,parentId)||
    data?.version!==1||data.country!==country||data.parentId!==parentId||
    !sourceValid(data.source)||!Array.isArray(data.nodes))throw Error('Invalid administrative catalog');
  const seen=new Set();
  return data.nodes.map(raw=>{
    if(!raw||!validId(country,raw.id)||raw.id===parentId||seen.has(raw.id)||
       !/^[A-Za-z][A-Za-z0-9_-]{0,39}$/.test(raw.level??'')||
       !raw.names||!validText(raw.names.local)||
       Object.keys(raw.names).some(k=>!['local','ko','en','ja'].includes(k)||!validText(raw.names[k]))||
       (raw.code!==undefined&&!validText(raw.code))||
       (raw.aliases!==undefined&&(!Array.isArray(raw.aliases)||!raw.aliases.every(validText)))||
       (raw.point!==null&&!validPoint(raw.point))||
       typeof raw.hasChildren!=='boolean'||(!raw.point&&!raw.hasChildren))throw Error('Invalid administrative region');
    seen.add(raw.id);
    return Object.freeze({id:raw.id,countryCode:country,parentId,level:raw.level,code:raw.code??null,
      names:Object.freeze({...raw.names}),aliases:Object.freeze([...(raw.aliases??[])]),
      point:raw.point?Object.freeze({lat:raw.point.lat,lon:raw.point.lon}):null,
      hasChildren:raw.hasChildren,source:Object.freeze({...data.source})});
  });
}

export function adminName(node,lang='ko'){
  return node.names[lang]||node.names.local||node.names.en;
}

// The filename is derived from a validated, country-scoped ID. No arbitrary URLs.
export function createChunkAdapter(country,{fetcher=fetch}={}){
  if(!validCountry(country))throw Error('Invalid country');
  return async parentId=>{
    if(parentId!==null&&!validId(country,parentId))throw Error('Invalid parent region');
    const key=parentId===null?'index':parentId.slice(3);
    if(parentId!==null&&key==='index')throw Error('Reserved region ID');
    const url=new URL('./locations/'+country.toLowerCase()+'/'+key+'.json',import.meta.url);
    const response=await fetcher(url,{signal:AbortSignal.timeout(8000)});
    if(!response.ok)throw Error('Administrative catalog unavailable');
    return readAdminChunk(await response.json(),country,parentId);
  };
}

export function createAdminStore(adapters){
  const pending=new Map(),known=new Map();
  function children(country,parentId=null){
    if(!validCountry(country)||!Object.hasOwn(adapters,country)||
       (parentId!==null&&(!validId(country,parentId)||!known.get(parentId)?.hasChildren)))return Promise.reject(Error('Unsupported administrative region'));
    const key=country+'|'+(parentId??'');
    if(!pending.has(key)){
      const request=Promise.resolve().then(()=>adapters[country](parentId)).then(nodes=>{
        if(!Array.isArray(nodes))throw Error('Invalid administrative catalog');
        const seen=new Set();
        for(const node of nodes){
          if(!validId(country,node.id)||node.countryCode!==country||node.parentId!==parentId||
             node.id===parentId||seen.has(node.id)||
             (known.has(node.id)&&known.get(node.id).parentId!==parentId))throw Error('Invalid administrative hierarchy');
          seen.add(node.id);
        }
        for(const node of nodes)known.set(node.id,node);
        return Object.freeze([...nodes]);
      }).catch(error=>{pending.delete(key);throw error;});
      pending.set(key,request);
    }
    return pending.get(key);
  }
  return Object.freeze({children});
}

const kmaSource=Object.freeze({id:'KMA',version:'20260930',url:'https://www.data.go.kr/data/15084084/openapi.do',license:'KOGL Type 1'});
const pathKey=(province,district='',town='')=>JSON.stringify([province,district,town]);
const koreanId=code=>'KR:'+code;
const indexes=new WeakMap();

// Keep all legacy rows, including repeated labels. The first row for a path
// is the existing picker representative; each official code remains addressable.
export function koreanAdminIndex(rows){
  if(indexes.has(rows))return indexes.get(rows);
  const paths=new Map(),byId=new Map(),groups=new Map();
  for(const row of rows){
    const key=pathKey(row.province,row.district,row.town);
    if(!paths.has(key))paths.set(key,row);
  }
  for(const row of rows){
    const level=row.town?'town':row.district?'district':'province';
    const parent=level==='town'?paths.get(pathKey(row.province,row.district)):
      level==='district'?paths.get(pathKey(row.province)):null;
    if(level!=='province'&&!parent)throw Error('Missing KMA parent');
    const id=koreanId(row.code),parentId=parent?koreanId(parent.code):null;
    const label=row.town||row.district||row.province;
    const node={id,countryCode:'KR',parentId,level,code:row.code,
      names:Object.freeze({local:label,ko:label}),aliases:Object.freeze([]),
      point:Object.freeze({lat:row.lat,lon:row.lon}),hasChildren:false,
      source:kmaSource,legacyRow:row};
    if(byId.has(id))throw Error('Duplicate KMA code');
    byId.set(id,node);
    if(!groups.has(parentId))groups.set(parentId,[]);
    groups.get(parentId).push(node);
  }
  for(const node of byId.values()){
    node.hasChildren=groups.has(node.id);
    Object.freeze(node);
  }
  for(const nodes of groups.values())Object.freeze(nodes);
  const empty=Object.freeze([]);
  const index=Object.freeze({
    get:id=>byId.get(id),
    children:(parentId=null)=>groups.get(parentId)??empty,
    byPath:(province,district='',town='')=>{
      const row=paths.get(pathKey(province,district,town));
      return row?byId.get(koreanId(row.code)):undefined;
    }
  });
  indexes.set(rows,index);
  return index;
}
export async function loadKoreanAdmin(fetcher=fetch){
  return koreanAdminIndex(await loadKoreanRegions(fetcher));
}
export const adminStore=createAdminStore(Object.fromEntries(availableAdminCountries().map(({code})=>[code,code==='KR'?async parentId=>(await loadKoreanAdmin()).children(parentId):createChunkAdapter(code)])));

export function adminPlace(node,path=[node]){
  if(!node?.point)return null;
  const {lat,lon}=node.point;
  if(node.countryCode==='KR'&&node.legacyRow)return {lat,lon,placeId:node.id,countryCode:'KR',
    name:regionName(node.legacyRow),region:node.code,regionRow:node.legacyRow};
  return {lat,lon,placeId:node.id,countryCode:node.countryCode,name:adminName(node),
    labels:{...node.names},officialCode:node.code,adminPath:path.map(n=>({...n.names}))};
}

export function isKoreanCoordinateCandidate(point){
  return validPoint(point)&&point.lat>=32.5&&point.lat<=39&&point.lon>=124&&point.lon<=132;
}
// Coordinates are retained even when the nearest label is known.
export async function resolveCoordinatePlace(point,load=loadKoreanRegions){
  if(!isKoreanCoordinateCandidate(point))return point;
  try{
    const near=nearestKoreanRegion(await load(),point);
    if(near)return {...point,name:regionName(near),regionRow:near,countryCode:'KR'};
  }catch{}
  return point;
}
