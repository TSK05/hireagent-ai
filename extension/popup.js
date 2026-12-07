import {parsePacket,propose,targetUrl} from './mapping.mjs';
import {inspectPage} from './page.mjs';
const $=id=>document.getElementById(id);
let review=null;
function status(s){$('status').textContent=s;}
function reset(){review=null;$('preview').hidden=true;$('confirm').checked=false;$('fill').disabled=true;$('fields').replaceChildren();}
$('packet').addEventListener('input',reset);
$('paste').addEventListener('click',async()=>{
 if($('scan').disabled)return;
 reset();
 try{
  if(!navigator.clipboard?.readText)throw new Error('Clipboard reading unavailable');
  const raw=await navigator.clipboard.readText();
  if(raw.length>30000)throw new Error('Packet too large');
  parsePacket(raw);
  $('packet').value=raw;status('Packet loaded. Click Preview fields.');
 }catch{status('Clipboard access unavailable or invalid packet. Copy the private packet in HireAgent, then paste with Command + V.');}
});
$('confirm').addEventListener('change',()=>{$('fill').disabled=!review||!$('confirm').checked;});
async function active(){const [tab]=await chrome.tabs.query({active:true,currentWindow:true});if(!tab?.id||!tab.url)throw new Error('Open your employer application in the active tab.');return tab;}
async function execute(tabId,args){const [result]=await chrome.scripting.executeScript({target:{tabId},func:inspectPage,args});if(!result?.result)throw new Error('Unable to inspect this page.');if(result.result.error)throw new Error(result.result.error);return result.result;}
$('scan').addEventListener('click',async()=>{
 reset();$('scan').disabled=true;$('packet').disabled=true;
 try{
  const raw=$('packet').value;if(raw.length>30000)throw new Error('Packet too large.');
  const packet=parsePacket(raw);const tab=await active();
  if(targetUrl(tab.url)!==packet.target)throw new Error('The active page does not match the approved application URL. Copy a new packet after reviewing the exact employer form URL.');
  const result=await execute(tab.id,[packet.target]);
  const rows=propose(result.fields||[],packet);
  if(!rows.length){status('No supported empty fields found. Fill this page manually.');return;}
  review={tabId:tab.id,target:packet.target,rows};
  $('target').textContent=packet.target;
  for(const [i,row] of rows.entries()){
   const label=document.createElement('label');label.className='field';
   const cb=document.createElement('input');cb.type='checkbox';cb.dataset.index=String(i);
   const span=document.createElement('span');const title=document.createElement('strong');title.textContent=row.descriptor.label;
   const value=document.createElement('small');value.textContent=row.value;span.append(title,value);label.append(cb,span);$('fields').append(label);
  }
  $('preview').hidden=false;status(rows.length+' suggested fields. Select only the values you want to fill.');
 }catch(e){status(e.message||'Preview failed.');}finally{$('scan').disabled=false;$('packet').disabled=false;}
});
$('fill').addEventListener('click',async()=>{
 if(!review||!$('confirm').checked)return;
 const chosen=Array.from($('fields').querySelectorAll('input:checked')).map(el=>review.rows[Number(el.dataset.index)]).filter(Boolean);
 if(!chosen.length){status('Select at least one field.');return;}
 const r=review;$('fill').disabled=true;$('scan').disabled=true;$('packet').disabled=true;$('confirm').disabled=true;
 try{
  const tab=await active();
  if(tab.id!==r.tabId||targetUrl(tab.url)!==r.target)throw new Error('The active page changed. Preview again.');
  const result=await execute(tab.id,[r.target,chosen]);
  reset();$('packet').value='';status(result.filled+' filled, '+result.skipped+' skipped. Review every value on the employer page. Upload your resume and submit manually.');
 }catch(e){reset();status(e.message||'Filling failed. Preview again.');}finally{$('scan').disabled=false;$('packet').disabled=false;$('confirm').disabled=false;}
});
