// Restrict submission assistance to known hosted ATS URLs for the exact same job.
export function supportedTarget(target,jobUrl){
 function key(value){
  try{
   const u=new URL(value),p=u.pathname.split('/').filter(Boolean);
   if(u.protocol!=='https:'||u.username||u.password||u.port)return '';
   if(['boards.greenhouse.io','job-boards.greenhouse.io'].includes(u.hostname)&&p.length===3&&p[1]==='jobs'&&/^[\w-]{1,100}$/.test(p[0])&&/^\d+$/.test(p[2]))return 'greenhouse/'+p[0]+'/'+p[2];
   if(['jobs.lever.co','jobs.eu.lever.co'].includes(u.hostname)&&[2,3].includes(p.length)&&/^[\w-]{1,100}$/.test(p[0])&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(p[1])&&(p.length===2||p[2]==='apply'))return u.hostname+'/'+p[0]+'/'+p[1];
  }catch{}return '';
 }
 const a=key(target),b=key(jobUrl);return !!a&&a===b;
}
// Runs in the browser's isolated world. No imported variables or network requests.
export async function approvedForm(expected,action='preview',payload={}){
 const u=new URL(location.href);u.hash='';
 if(u.protocol!=='https:'||u.href!==expected)return {error:'The exact approved employer page changed.'};
 if(!['boards.greenhouse.io','job-boards.greenhouse.io','jobs.lever.co','jobs.eu.lever.co'].includes(u.hostname))return {error:'This provider is manual-only.'};
 const clean=s=>String(s||'').replace(/\s+/g,' ').trim().slice(0,300);
 const visible=el=>!!el.getClientRects().length&&getComputedStyle(el).visibility==='visible'&&getComputedStyle(el).display!=='none'&&!el.closest('[inert],[aria-hidden="true"]');
 const label=el=>clean(Array.from(el.labels||[]).map(l=>l.textContent).join(' ')||el.getAttribute('aria-label')||String(el.getAttribute('aria-labelledby')||'').split(/\s+/).map(id=>document.getElementById(id)?.textContent||'').join(' '));
 const submitLabel=el=>clean(el.tagName==='INPUT'?el.value:el.textContent||el.getAttribute('aria-label'));
 const captcha=document.querySelector('iframe[src*="captcha" i],iframe[src*="challenges.cloudflare" i],.g-recaptcha,.h-captcha,[data-sitekey],input[name*="captcha" i]');
 if(captcha)return {error:'A CAPTCHA or anti-bot control was detected. Complete and submit manually.'};
 const forms=Array.from(document.forms).filter(f=>visible(f)&&!f.querySelector('input[type="password"]')&&Array.from(f.elements).some(el=>el.type==='email'||/\bemail\b/i.test(label(el))));
 if(forms.length!==1)return {error:'Could not identify one supported native application form. Use manual submission.'};
 const form=forms[0];
 if(form.target&&form.target!=='_self')return {error:'Unsupported form target. Submit manually.'};
 const buttons=Array.from(form.elements).filter(el=>el.type==='submit'&&!el.disabled&&visible(el)&&/^(submit application|submit your application|apply now|submit)$/i.test(submitLabel(el)));
 if(buttons.length!==1)return {error:'Could not identify one final application submit button. Submit manually.'};
 const button=buttons[0];
 const dest=new URL(button.getAttribute('formaction')||form.action||u.href,u.href);
 const method=(button.getAttribute('formmethod')||form.method||'get').toLowerCase();
 if(dest.protocol!=='https:'||dest.origin!==u.origin||dest.username||dest.password||method!=='post'||(button.getAttribute('formtarget')&&!['_self'].includes(button.getAttribute('formtarget'))))return {error:'Unsupported submission destination or method. Submit manually.'};
 const resumeFields=Array.from(form.elements).filter(el=>el.type==='file'&&!el.disabled&&!el.multiple&&visible(el)&&/^(resume|cv|resume cv|upload resume|upload your resume|upload cv|upload your cv|attach resume|attach your resume|resume or cv)(?: required)?$/i.test(label(el).replace(/[^a-zA-Z ]+/g,' ').replace(/\s+/g,' ').trim()));
 if(action==='attach'){
  if(resumeFields.length!==1||resumeFields[0].files.length)return {error:'No unique empty supported resume field. Attach manually.'};
  const {name,type,base64}=payload;
  if(typeof name!=='string'||name.length>200||!/\.(pdf|docx)$/i.test(name)||typeof base64!=='string'||base64.length>7000000)return {error:'Invalid resume file.'};
  const bytes=Uint8Array.from(atob(base64),c=>c.charCodeAt(0));
  if(!bytes.length||bytes.length>5*1024*1024)return {error:'Resume must be at most 5 MB.'};
  const pdf=/\.pdf$/i.test(name),mime=pdf?'application/pdf':'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  if(pdf?String.fromCharCode(...bytes.slice(0,5))!=='%PDF-':bytes[0]!==80||bytes[1]!==75)return {error:'File does not match its extension.'};
  const el=resumeFields[0],accept=String(el.accept||'').toLowerCase().split(',').map(x=>x.trim()).filter(Boolean);
  if(accept.length&&!accept.includes(pdf?'.pdf':'.docx')&&!accept.includes(mime)&&!accept.includes('*/*'))return {error:'Employer field does not accept this file type.'};
  const dt=new DataTransfer();dt.items.add(new File([bytes],name,{type:mime}));
  el.files=dt.files;el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));
  return {attached:el.files?.length===1&&el.files[0].name===name};
 }
 if(!['preview','submit'].includes(action))return {error:'Unknown action.'};
 const fields=Array.from(form.elements).filter(el=>!el.disabled&&['INPUT','TEXTAREA','SELECT'].includes(el.tagName)&&!['submit','button','reset','image'].includes(el.type));
 if(fields.length>300)return {error:'Complex form; review and submit manually.'};
 if(fields.some(el=>el.type==='password'))return {error:'Login forms are manual-only.'};
 // Hash form state locally; never return field contents to the extension.
 const serialize=()=>JSON.stringify({url:u.href,action:dest.href,method,button:submitLabel(button),fields:fields.map(el=>[el.tagName,el.type,el.name,el.id,label(el),el.required,el.checked,el.type==='file'?Array.from(el.files||[]).map(f=>[f.name,f.size,f.lastModified]):el.tagName==='SELECT'?Array.from(el.selectedOptions).map(o=>o.value):el.value])});
 const state=serialize();
 if(state.length>250000)return {error:'Complex form; review and submit manually.'};
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(state))),b=>b.toString(16).padStart(2,'0')).join('');
 const invalid=fields.filter(el=>el.willValidate&&!el.validity.valid).length;
 if(action==='preview')return {hash,invalid,button:submitLabel(button),destination:dest.origin,fieldCount:fields.filter(visible).length,attachments:fields.filter(el=>el.type==='file').reduce((n,el)=>n+(el.files?.length||0),0)};
 if(payload.hash!==hash||invalid||!form.isConnected||!button.isConnected||button.disabled)return {error:'The form changed or has invalid fields. Review it again.'};
 if(serialize()!==state||new URL(button.getAttribute('formaction')||form.action||u.href,u.href).href!==dest.href||(button.getAttribute('formmethod')||form.method||'get').toLowerCase()!==method||location.href.split('#')[0]!==expected)return {error:'Form changed during review; inspect again.'};
 if(!form.checkValidity())return {error:'The form has invalid fields. Complete them manually.'};
 if(form.dataset.hireagentSubmissionAttempt==='1')return {error:'A submission was already attempted on this page. Verify the outcome before retrying manually.'};
 if(serialize()!==state||!button.isConnected||button.disabled)return {error:'Form changed during validation.'};
 form.dataset.hireagentSubmissionAttempt='1';
 // One native submit-button click; no retries or direct HTTP requests.
 button.click();
 return {attempted:true};
}
