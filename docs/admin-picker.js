import {adminCountries,availableAdminCountries,adminStore,adminName,adminPlace} from './admin-regions.js?v=5';
import {mountSearchableSelect} from './searchable-select.js?v=4';

const byId=id=>document.getElementById(id);
const language=()=>document.documentElement.lang||'ko';
const countryLabel=code=>{
  try{return new Intl.DisplayNames([language()],{type:'region'}).of(code)||code;}catch{return code;}
};
const nodeLabel=node=>{
  const label=adminName(node,language());
  return node.countryCode==='KR'&&node.level==='district'?label.replace(/^(.+?시)(.+구)$/u,'$1 $2'):label;
};

export function mountAdminPicker({t,selectedCountry,onChoose,store=adminStore}){
  const root=byId('regional-options'),country=byId('admin-country'),levels=byId('admin-levels');
  const status=byId('admin-status'),apply=byId('apply-admin'),retry=byId('admin-retry');
  const countryPicker=mountSearchableSelect(country,{label:()=>country.getAttribute('aria-label')||'Country',empty:()=>t('searchEmpty')});
  const entries=[];
  let revision=0,activeCountry='',message='',failed=null;

  function tell(key=''){
    message=key;status.textContent=key?t(key):'';
    retry.hidden=key!=='regionsFailed';
  }
  function clearFrom(depth){
    while(entries.length>depth){
      const entry=entries.pop();entry.picker.destroy();entry.label.remove();
    }
  }
  function draft(){return entries.map(e=>e.nodes.find(n=>n.id===e.input.value)).filter(Boolean);}
  function syncApply(){apply.disabled=!draft().at(-1)?.point;}
  function fill(entry){
    const selected=entry.input.value;
    const labels=new Set();
    const nodes=entry.nodes.filter(n=>{
      // The legacy picker displayed one Ieodo label while retaining both codes.
      const label=nodeLabel(n);
      if(n.countryCode==='KR'&&labels.has(label))return false;
      labels.add(label);return true;
    });
    nodes.sort((a,b)=>nodeLabel(a).localeCompare(nodeLabel(b),language()));
    entry.caption.textContent=entry.level.labels[language()]||entry.level.labels.en;
    entry.input.replaceChildren(new Option(t('chooseAdminArea'),''),...nodes.map(n=>new Option(nodeLabel(n),n.id)));
    entry.input.value=selected;
    if(entry.input.selectedIndex<0)entry.input.value='';
    entry.picker.sync();
  }
  function appendLevel(nodes,depth){
    const descriptor=adminCountries[activeCountry];
    const level=descriptor?.levels.find(l=>l.key===nodes[0]?.level);
    if(!level||!nodes.length)return;
    const label=document.createElement('label'),caption=document.createElement('span'),input=document.createElement('select');
    input.id='admin-level-'+depth;
    label.append(caption,input);levels.append(label);
    const entry={label,caption,input,level,nodes};
    entry.picker=mountSearchableSelect(input,{label:()=>caption.textContent,empty:()=>t('searchEmpty'),words:true,aliases:id=>{
      const node=entry.nodes.find(n=>n.id===id);
      return node?[...Object.values(node.names),...node.aliases]:[];
    }});
    entries.push(entry);fill(entry);
    input.addEventListener('change',()=>{
      ++revision;clearFrom(depth+1);failed=null;tell();syncApply();
      const node=entry.nodes.find(n=>n.id===input.value);
      if(node?.hasChildren)load(node.id,depth+1);
    });
  }
  async function load(parentId,depth){
    const current=++revision,code=activeCountry;
    clearFrom(depth);failed=null;tell('regionsLoading');syncApply();
    try{
      const nodes=await store.children(code,parentId);
      if(current!==revision||!root.open)return;
      appendLevel(nodes,depth);tell();syncApply();
    }catch{
      if(current!==revision||!root.open)return;
      failed={parentId,depth};tell('regionsFailed');syncApply();
    }
  }
  function populateCountries(){
    const countries=availableAdminCountries();
    const previous=country.value||activeCountry;
    country.replaceChildren(new Option(t('chooseAdminArea'),''),...countries.map(c=>new Option(countryLabel(c.code),c.code)));
    country.value=countries.some(c=>c.code===previous)?previous:'';
    country.disabled=!countries.length;
    country.setAttribute('aria-label',t('adminCountry'));countryPicker.sync();
  }
  function start(){
    ++revision;clearFrom(0);failed=null;tell();
    activeCountry=country.value;syncApply();
    if(activeCountry)load(null,0);
  }
  function cancel(){
    ++revision;failed=null;clearFrom(0);tell();syncApply();countryPicker.close();
    if(root.open)root.open=false;
  }
  function syncOpen(){
    if(!root.open){++revision;clearFrom(0);failed=null;tell();syncApply();countryPicker.close();return;}
    populateCountries();
    const preferred=selectedCountry();
    country.value=availableAdminCountries().some(c=>c.code===preferred)?preferred:'';
    countryPicker.sync();start();
  }
  root.addEventListener('toggle',syncOpen);
  root.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&root.open){event.preventDefault();cancel();root.querySelector('summary').focus();}
  });
  country.addEventListener('change',()=>{if(root.open)start();});
  retry.addEventListener('click',()=>{if(failed)load(failed.parentId,failed.depth);});
  apply.addEventListener('click',()=>{
    const path=draft(),node=path.at(-1),next=adminPlace(node,path);
    if(!next)return;
    cancel();onChoose(next);
  });
  function translate(){
    populateCountries();
    for(const entry of entries)fill(entry);
    tell(message);syncApply();
  }
  if(root.open)syncOpen();
  return {translate,cancel};
}
