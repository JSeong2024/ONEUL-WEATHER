const el=id=>document.getElementById(id);
el('settings').addEventListener('submit',event=>{
  event.preventDefault();
  try{
    const endpoint=new URL(el('endpoint').value);
    if(endpoint.protocol!=='https:'&&!(endpoint.protocol==='http:'&&['localhost','127.0.0.1'].includes(endpoint.hostname)))throw Error('Use an HTTPS Worker URL.');
    if(endpoint.username||endpoint.password)throw Error('Do not include credentials in the URL.');
    const url=new URL('/weather.svg',endpoint.origin);
    for(const key of ['lat','lon','name','lang','unit','theme','animated','style','scene','eclipse']){const value=el(key).value.trim();if(key!=='name'||value)url.searchParams.set(key,value);}
    const src=url.toString();
    el('output').value=`![Weather](${src})`;
    el('copy').disabled=false;
    el('preview-note').textContent='Loading weather data…';
    el('preview').onload=()=>{el('preview-note').textContent='Weather widget preview.';};
    el('preview').onerror=()=>{el('preview-note').textContent='Could not load the widget. Check the Worker URL and parameters.';};
    el('preview').src=src;
    el('status').textContent='';
  }catch(error){el('status').textContent=error.message;}
});
el('copy').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(el('output').value);el('status').textContent='Markdown copied.';}catch{el('output').select();el('status').textContent='Copy the selected text manually.';}});
