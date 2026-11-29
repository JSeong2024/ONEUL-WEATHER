// Set a verified production Worker origin after deployment. Empty means self-hosted mode.
export const publicEndpoint='';
export const serviceVersion='0.6.2';
export function endpointOrigin(value){
  if(!value)return '';
  const u=new URL(value);
  if(u.protocol!=='https:'||u.username||u.password||u.pathname!=='/'||u.search||u.hash)throw Error('Use a public HTTPS origin without a path or credentials.');
  return u.origin;
}
export function embedCode(url,format='markdown'){
  const src=String(url);
  if(format==='html')return '<p align="center">\n  <img src="'+src.replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;')+'" alt="Weather">\n</p>';
  return '![Weather]('+src+')';
}
export async function checkService(origin,fetcher=fetch,signal=AbortSignal.timeout(5000)){
  const r=await fetcher(new URL('/health',origin),{signal,cache:'no-store'});
  if(!r.ok)throw Error('Service unavailable');
  const data=await r.json();
  if(data?.status!=='ok'||typeof data.version!=='string')throw Error('Unexpected service response');
  return {version:data.version,rateLimit:data.rateLimit===true};
}
