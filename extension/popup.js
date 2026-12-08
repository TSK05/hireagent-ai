import {parsePacket,propose,targetUrl} from './mapping.mjs';
import {inspectPage} from './page.mjs';
import {approvedForm,supportedTarget} from './approval.mjs';
const $=id=>document.getElementById(id);
let review=null;
function status(s){$('status').textContent=s;}
function reset(){review=null;$('preview').hidden=true;$('confirm').checked=false;$('fill').disabled=true;$('fields').replaceChildren();}
$('packet').addEventListener('input',reset);
$('paste').addEventListener('click',async()=>{
 if($('scan').disabled||appBusy||attempted)return;
 clearSubmission();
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
 if(appBusy||attempted)return;
 clearSubmission();reset();$('scan').disabled=true;$('packet').disabled=true;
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
 if(appBusy||attempted||!review||!$('confirm').checked)return;
 clearSubmission();
 const chosen=Array.from($('fields').querySelectorAll('input:checked')).map(el=>review.rows[Number(el.dataset.index)]).filter(Boolean);
 if(!chosen.length){status('Select at least one field.');return;}
 const r=review;$('fill').disabled=true;$('scan').disabled=true;$('packet').disabled=true;$('confirm').disabled=true;
 try{
  const tab=await active();
  if(tab.id!==r.tabId||targetUrl(tab.url)!==r.target)throw new Error('The active page changed. Preview again.');
  const result=await execute(tab.id,[r.target,chosen]);
  reset();status(result.filled+' filled, '+result.skipped+' skipped. Review every value on the employer page. Complete remaining fields manually, then use Assisted application if supported.');
 }catch(e){reset();status(e.message||'Filling failed. Preview again.');}finally{$('scan').disabled=false;$('packet').disabled=false;$('confirm').disabled=false;}
});

let submission=null,attempted=false,appBusy=false;
const appStatus=s=>{$('applicationStatus').textContent=s;};
function clearSubmission(){submission=null;$('submitPreview').hidden=true;$('submitApprove').checked=false;$('submitOnce').disabled=true;}
function appControls(){
 $('attach').disabled=appBusy||attempted||!$('resume').files?.length||!$('attachApprove').checked;
 $('reviewSubmit').disabled=appBusy||attempted;
 $('submitOnce').disabled=appBusy||attempted||!submission||!$('submitApprove').checked;
 for(const id of ['resume','attachApprove','submitApprove','packet','scan','paste','fill','confirm'])$(id).disabled=appBusy||attempted||(id==='fill'&&(!review||!$('confirm').checked));
}
$('packet').addEventListener('input',clearSubmission);
$('resume').addEventListener('change',()=>{$('attachApprove').checked=false;clearSubmission();appControls();});
$('attachApprove').addEventListener('change',appControls);
$('submitApprove').addEventListener('change',appControls);
async function appContext(){
 const packet=parsePacket($('packet').value),tab=await active();
 if(!supportedTarget(packet.target,packet.jobUrl))throw Error('Only verified same-job Greenhouse and Lever hosted forms are supported.');
 if(targetUrl(tab.url)!==packet.target)throw Error('Active tab is not the exact approved employer form.');
 return {tabId:tab.id,target:packet.target};
}
async function perform(ctx,action,payload={}){
 const tab=await active();
 if(tab.id!==ctx.tabId||targetUrl(tab.url)!==ctx.target)throw Error('Active employer tab changed. Start review again.');
 const [r]=await chrome.scripting.executeScript({target:{tabId:ctx.tabId},func:approvedForm,args:[ctx.target,action,payload]});
 if(!r?.result)throw Error('Could not verify form action outcome. Check the employer page; do not repeat submission blindly.');
 if(r.result.error)throw Error(r.result.error);
 return r.result;
}
$('attach').addEventListener('click',async()=>{
 if(appBusy||attempted||$('scan').disabled||!$('attachApprove').checked)return;
 clearSubmission();appBusy=true;appControls();
 try{
  const ctx=await appContext(),file=$('resume').files[0];
  if(!file||file.size>5*1024*1024||!/\.(pdf|docx)$/i.test(file.name))throw Error('Choose a PDF or DOCX up to 5 MB.');
  const base64=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(String(r.result).split(',')[1]);r.onerror=reject;r.readAsDataURL(file);});
  const result=await perform(ctx,'attach',{name:file.name,base64});
  appStatus(result.attached?'Resume selected in employer form. Verify upload completion on the page.':'Could not confirm attachment. Attach manually.');
 }catch(e){appStatus(e.message||'Attachment failed.');}
 finally{$('resume').value='';$('attachApprove').checked=false;appBusy=false;appControls();}
});
$('reviewSubmit').addEventListener('click',async()=>{
 if(appBusy||attempted||$('scan').disabled)return;
 clearSubmission();appBusy=true;appControls();
 try{
  const ctx=await appContext(),r=await perform(ctx,'preview');
  if(r.invalid)throw Error(r.invalid+' fields fail browser validation. Complete and review them manually.');
  submission={...ctx,hash:r.hash};
  $('submitDetails').textContent='Exact page: '+ctx.target+'\nDestination: '+r.destination+'\nButton: '+r.button+' · '+r.fieldCount+' visible fields · '+r.attachments+' selected files. Browser validation cannot confirm all screening or upload requirements.';
  $('submitPreview').hidden=false;appStatus('Review the actual employer form, including any fields this extension cannot inspect.');
 }catch(e){appStatus(e.message||'Form review failed.');}
 finally{appBusy=false;appControls();}
});
$('submitOnce').addEventListener('click',async()=>{
 if(appBusy||attempted||$('scan').disabled||!submission||!$('submitApprove').checked)return;
 const ctx=submission;
 if(!confirm('Send the reviewed application once to '+ctx.target+'? Verify all answers and attachments before proceeding.'))return;
 attempted=true;clearSubmission();appBusy=true;appControls();
 try{
  const r=await perform(ctx,'submit',{hash:ctx.hash});
  appStatus(r.attempted?'Submission click attempted. Check the employer page or email for confirmation. Do not repeat until outcome is known.':'Outcome unknown. Check employer page before retrying.');
 }catch(e){appStatus((e.message||'Outcome unknown.')+' Verify the employer page before any retry.');}
 finally{appBusy=false;appControls();}
});
appControls();
