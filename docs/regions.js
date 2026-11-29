// Shared region catalog helpers. KMA names and official grid cells are preserved.
export function catalogRows(data){
  if(data?.version!==1||!Array.isArray(data.rows)||!data.rows.length)throw Error('Korean region catalog unavailable.');
  const seen=new Set();
  return data.rows.map(row=>{
    const [code,province,district,town,nx,ny,lat,lon]=row;
    if(!Array.isArray(row)||row.length!==8||!/^\d{10}$/.test(code)||seen.has(code)||typeof province!=='string'||!province||typeof district!=='string'||typeof town!=='string'||!Number.isInteger(nx)||nx<1||nx>149||!Number.isInteger(ny)||ny<1||ny>253||!Number.isFinite(lat)||Math.abs(lat)>90||!Number.isFinite(lon)||Math.abs(lon)>180)throw Error('Invalid Korean region catalog.');
    seen.add(code);
    return {code,province,district,town,nx,ny,lat,lon};
  });
}
const splitDistrict=name=>name.replace(/^(.+?시)(.+구)$/u,'$1 $2');
export function regionName(row,mode='standard'){
  const province=row.province,district=splitDistrict(row.district),town=row.town;
  const base=province==='세종특별자치시'?'세종시':province;
  if(mode==='full')return [...new Set([province,district,town].filter(Boolean))].join(' ');
  if(!district)return [base,town].filter(Boolean).join(' ');
  if(district===province)return [base,town].filter(Boolean).join(' ');
  const short=mode==='short'?district.replace(/^.+?시 /u,''):district;
  return [short,town].filter(Boolean).join(' ');
}
const normalize=s=>String(s).normalize('NFC').replace(/[\s·.]/gu,'').toLocaleLowerCase();
export function searchKoreanRegions(rows,query,mode='standard'){
  const q=normalize(query);if(q.length<2||q.length>100)return [];
  return rows.map(row=>{
    const name=regionName(row,mode),full=regionName(row,'full');
    const fields=[row.province,row.district,row.town,name,full].map(normalize);
    const rank=fields.slice(1).some(v=>v===q)||normalize(name)===q?0:fields.some(v=>v.startsWith(q))?1:fields.some(v=>v.includes(q))?2:3;
    return {row,name,full,rank};
  }).filter(v=>v.rank<3).sort((a,b)=>a.rank-b.rank||Number(!!a.row.town)-Number(!!b.row.town)||Number(!!a.row.district)-Number(!!b.row.district)||a.row.code.localeCompare(b.row.code)).slice(0,40).map(({row,name,full})=>({...row,region:row,name,context:full,countryCode:'KR',timezone:'Asia/Seoul'}));
}
export function nearestKoreanRegion(rows,point,maxKm=12){
  if(!Number.isFinite(point.lat)||!Number.isFinite(point.lon)||point.lat<32.5||point.lat>39||point.lon<124||point.lon>132)return null;
  const scale=111.195*Math.cos(point.lat*Math.PI/180);
  let nearest=null,best=maxKm*maxKm;
  for(const row of rows){
    if(!row.town)continue;
    const d=(row.lat-point.lat)*111.195, e=(row.lon-point.lon)*scale, distance=d*d+e*e;
    if(distance<best){best=distance;nearest=row;}
  }
  return nearest;
}
let pending;
export function loadKoreanRegions(fetcher=fetch){
  if(!pending)pending=(async()=>{
    const response=await fetcher(new URL('./locations/kr.json',import.meta.url),{signal:AbortSignal.timeout(8000)});
    if(!response.ok)throw Error('Korean region catalog unavailable.');
    return catalogRows(await response.json());
  })().catch(error=>{pending=null;throw error;});
  return pending;
}
