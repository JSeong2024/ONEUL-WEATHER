// Set a verified production Worker origin after deployment. Empty means self-hosted mode.
export const publicEndpoint='https://oneul-weather.oneul.workers.dev';
export const serviceVersion='1.2.0';
export function endpointOrigin(value){
  if(!value)return '';
  const u=new URL(value);
  if(u.protocol!=='https:'||u.username||u.password||u.pathname!=='/'||u.search||u.hash)throw Error('Use a public HTTPS origin without a path or credentials.');
  return u.origin;
}
export function embedCode(url,format='markdown'){
  const project='https://github.com/JSeong2024/ONEUL-WEATHER';
  const src=String(url);
  if(format==='html'){
    const escaped=src.replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
    return `<p align="center">\n  <a href="${project}">\n    <img src="${escaped}" alt="Weather" width="480">\n  </a>\n</p>`;
  }
  return `[![Weather](${src})](${project})`;
}
export async function checkService(origin,fetcher=fetch,signal=AbortSignal.timeout(5000)){
  const r=await fetcher(new URL('/health',origin),{signal,cache:'no-store'});
  if(!r.ok)throw Error('Service unavailable');
  const data=await r.json();
  if(data?.status!=='ok'||typeof data.version!=='string')throw Error('Unexpected service response');
  return {version:data.version,rateLimit:data.rateLimit===true,...(data.metricsTiles===true?{metricsTiles:true}:{})};
}

// Keep coordinate URLs until the deployed Worker advertises region-code support.
export function supportsRegionCodes(version){
  return supportsPatch(version,1);
}

export function supportsImageToggle(version){
  return supportsPatch(version,2);
}

export function supportsTwoDayForecast(version){
  return supportsPatch(version,4);
}

export function supportsForecastLayout(version){
  const match=/^(\d+)\.(\d+)\.\d+$/.exec(version??'');
  return !!match&&(Number(match[1])>1||(Number(match[1])===1&&Number(match[2])>=1));
}

function supportsPatch(version,minimum){
  const m=/^(\d+)\.(\d+)\.(\d+)$/.exec(version??'');
  if(!m)return false;
  const [major,minor,patch]=m.slice(1).map(Number);
  return major>0||minor>7||(minor===7&&patch>=minimum);
}
