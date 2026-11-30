// Local, accessible searchable dropdown. The original select is the state source.
const normalize=s=>String(s).normalize('NFKC').trim().toLocaleLowerCase().replace(/\s+/gu,' ');
export function matchingOptions(options,query,{words=false}={}){
 const q=normalize(query);
 if(!q)return options;
 return options.filter(o=>{
  return [o.label,...(o.aliases??[])].some(value=>{
   const text=normalize(value);
   return text.startsWith(q)||(words&&text.split(' ').some(word=>word.startsWith(q)));
  });
 });
}

export function mountSearchableSelect(select,{label=()=>select.getAttribute('aria-label')||'',empty=()=> 'No results',words=false,aliases=()=>[],onChoose=()=>{},onEscape=()=>{}}={}){
 const lifetime=new AbortController();
 const id=select.id,root=document.createElement('div'),control=document.createElement('div'),input=document.createElement('input'),arrow=document.createElement('span'),panel=document.createElement('div'),list=document.createElement('div'),status=document.createElement('div');
 root.className='searchable-select';control.className='searchable-select-control';input.id=id+'-picker';input.type='text';input.autocomplete='off';input.spellcheck=false;
 input.setAttribute('role','combobox');input.setAttribute('aria-autocomplete','list');input.setAttribute('aria-expanded','false');input.setAttribute('aria-controls',id+'-options');
 arrow.className='searchable-select-arrow';arrow.setAttribute('aria-hidden','true');
 panel.className='searchable-select-panel';panel.hidden=true;list.id=id+'-options';list.setAttribute('role','listbox');status.className='searchable-select-empty';status.setAttribute('role','status');status.hidden=true;
 control.append(input,arrow);panel.append(list,status);root.append(control,panel);select.before(root);select.hidden=true;select.tabIndex=-1;select.setAttribute('aria-hidden','true');
 let opened=false,composing=false,active=-1,items=[],ignoreFocus=false;
 function selected(){return select.selectedOptions[0]?.textContent??'';}
 function highlight(i,scroll=true){
  active=i;for(const [n,el] of [...list.children].entries())el.setAttribute('aria-selected',String(items[n]?.value===select.value));
  for(const [n,el] of [...list.children].entries())el.classList.toggle('active',n===i);
  if(i>=0){input.setAttribute('aria-activedescendant',id+'-option-'+i);if(scroll)list.children[i]?.scrollIntoView({block:'nearest'});}
  else input.removeAttribute('aria-activedescendant');
 }
 function render(query=''){
  const options=[...select.options].filter(o=>!o.disabled).map(o=>({value:o.value,label:o.textContent,aliases:aliases(o.value)}));
  items=matchingOptions(options,query,{words});list.replaceChildren();
  for(const [i,item] of items.entries()){
   const el=document.createElement('div');el.id=id+'-option-'+i;el.setAttribute('role','option');el.textContent=item.label;el.addEventListener('mousedown',e=>e.preventDefault());el.addEventListener('click',e=>{e.preventDefault();choose(i);});list.append(el);
  }
  status.hidden=items.length>0;status.textContent=items.length?'':empty();
  const current=items.findIndex(o=>o.value===select.value);
  highlight(query? (items.length?0:-1):current,false);
  if(!query&&current>=0)list.children[current]?.scrollIntoView({block:'nearest'});
  else panel.scrollTop=0;
 }
 function open(){
  if(select.disabled||opened)return;
  opened=true;composing=false;input.value='';input.placeholder=selected();panel.hidden=false;input.setAttribute('aria-expanded','true');render();
 }
 function close(){
  opened=false;composing=false;panel.hidden=true;input.setAttribute('aria-expanded','false');input.removeAttribute('aria-activedescendant');input.value=selected();input.placeholder='';items=[];list.replaceChildren();status.hidden=true;active=-1;
 }
 function choose(i){
  const item=items[i];if(!item)return;
  const changed=select.value!==item.value;select.value=item.value;close();
  if(document.activeElement!==input){ignoreFocus=true;input.focus();ignoreFocus=false;}
  if(changed)select.dispatchEvent(new Event('change',{bubbles:true}));
  onChoose(item.value);
 }
 function sync(){
  input.disabled=select.disabled;input.setAttribute('aria-label',label());list.setAttribute('aria-label',label());
  if(opened&&!select.disabled){if(!composing)render(input.value);}else close();
 }
 input.addEventListener('focus',()=>{if(!ignoreFocus)open();});
 input.addEventListener('click',open);
 arrow.addEventListener('mousedown',e=>e.preventDefault());
 arrow.addEventListener('click',e=>{e.preventDefault();if(opened)close();else{input.focus();open();}});
 input.addEventListener('input',()=>{if(!opened){const q=input.value;open();input.value=q;}if(!composing)render(input.value);});
 input.addEventListener('compositionstart',()=>{if(!opened)open();composing=true;});
 input.addEventListener('compositionend',()=>{composing=false;if(opened)render(input.value);});
 input.addEventListener('keydown',e=>{
  if(e.isComposing||composing||e.keyCode===229)return;
  if(e.key==='Escape'&&opened){e.preventDefault();e.stopPropagation();close();onEscape();return;}
  if(e.key==='Tab'){close();return;}
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){
   e.preventDefault();if(!opened){open();return;}if(!items.length)return;
   const step=e.key==='ArrowDown'?1:-1;highlight(active<0?(step>0?0:items.length-1):(active+step+items.length)%items.length);
  }else if(e.key==='Enter'){e.preventDefault();if(opened)choose(active);else open();}
 });
 root.addEventListener('focusout',e=>{if(!root.contains(e.relatedTarget))close();});
 document.addEventListener('pointerdown',e=>{if(opened&&!root.contains(e.target))close();},{signal:lifetime.signal});
 select.addEventListener('change',sync,{signal:lifetime.signal});
 function focus(){input.focus();open();}
 function destroy(){lifetime.abort();root.remove();select.hidden=false;select.removeAttribute('aria-hidden');select.removeAttribute('tabindex');}
 sync();return {sync,close,focus,destroy};
}
