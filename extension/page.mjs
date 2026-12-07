// Serialized into Chrome's isolated world; do not reference imported variables here.
export function inspectPage(expected,chosen=[]){
 const u=new URL(location.href);u.hash='';
 if(u.protocol!=='https:'||u.href!==expected)return {error:'The current tab is not the exact approved employer page.'};
 const list=Array.from(document.querySelectorAll('input,textarea'));
 const clean=s=>String(s||'').replace(/\s+/g,' ').trim().slice(0,300);
 const describe=(el,index)=>{
  const type=el.tagName==='TEXTAREA'?'textarea':el.type;
  if(!['text','email','tel','url','textarea'].includes(type)||el.disabled||el.readOnly||el.value.trim()||el.closest('[inert],[aria-hidden="true"]'))return null;
  if(!el.form&&!el.closest('form,[role="form"]'))return null;
  const form=el.form||el.closest('form,[role="form"]');
  if(form.querySelector('input[type="password"]'))return null;
  const style=getComputedStyle(el);
  if(!el.getClientRects().length||style.visibility!=='visible'||style.display==='none'||Number(style.opacity)===0)return null;
  const label=clean(Array.from(el.labels||[]).map(x=>x.textContent).join(' ')||el.getAttribute('aria-label')||String(el.getAttribute('aria-labelledby')||'').split(/\s+/).map(id=>document.getElementById(id)?.textContent||'').join(' '));
  if(!label)return null;
  return {index,label,type,autocomplete:clean(el.autocomplete),name:clean(el.name),id:clean(el.id),maxLength:el.maxLength};
 };
 if(!chosen.length)return {fields:list.map(describe).filter(Boolean).slice(0,150)};
 let filled=0,skipped=0;
 for(const {descriptor:d,value} of chosen){
  const el=list[d.index];const now=el&&describe(el,d.index);
  if(!now||JSON.stringify(now)!==JSON.stringify(d)||typeof value!=='string'||!value||value.length>10000||(now.maxLength>=0&&value.length>now.maxLength)){skipped++;continue;}
  const proto=el.tagName==='TEXTAREA'?HTMLTextAreaElement.prototype:HTMLInputElement.prototype;
  const setter=Object.getOwnPropertyDescriptor(proto,'value')?.set;
  if(!setter){skipped++;continue;}
  setter.call(el,value);
  el.dispatchEvent(new Event('input',{bubbles:true}));
  el.dispatchEvent(new Event('change',{bubbles:true}));
  if(el.value===value)filled++;else skipped++;
 }
 return {filled,skipped};
}
