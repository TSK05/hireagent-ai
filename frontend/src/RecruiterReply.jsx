import React,{useState,useEffect} from 'react';
import {classifyRecruiter,dateSignals,possibleJobs,INTENTS,replyInput,replyTemplate} from './recruiterAssistant.js';
import {localRequest} from './localAi.js';
const blank={subject:'',excerpt:'',role:'',company:'',name:'',intent:'ack'};
export default function RecruiterReply({message,jobs=[],onReminder}){
 const [input,setInput]=useState(blank),[draft,setDraft]=useState(''),[approved,setApproved]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
 useEffect(()=>{setInput({...blank,subject:message?.subject||''});setDraft('');setApproved(false);setError('');setNotice('');},[message]);
 const analysis=classifyRecruiter(input.subject,input.excerpt);
 const dates=dateSignals(input.subject+'\n'+input.excerpt);
 const matches=possibleJobs({subject:input.subject},jobs);
 function change(k,v){setInput(x=>({...x,[k]:v}));setApproved(false);setDraft('');setNotice('');}
 async function generate(ai){
  setBusy(true);setError('');setNotice('');setApproved(false);
  try{
   const data=replyInput(input);
   if(ai){if(!confirm('Send only these entered fields to the authenticated local AI model? Review for private information first.'))return;const r=await localRequest('recruiter-reply',data);setDraft(r.text);setNotice(r.truncated?'Draft reached token limit; check completeness.':'Local AI draft ready for review.');}
   else{setDraft(replyTemplate(data));setNotice('Template draft ready for review.');}
  }catch(e){setError(e.message);}finally{setBusy(false);}
 }
 async function copy(){try{await navigator.clipboard.writeText(draft);setNotice('Reviewed text copied. Open Gmail and send manually only if appropriate.');}catch{setError('Clipboard unavailable. Select and copy the draft manually.');}}
 return <section className="panel form bulk-import"><h2>Recruiter reply studio</h2><p>Select an email above or manually enter a subject. Paste only a relevant excerpt you approve, not passwords, OTPs, identity documents or confidential material. The app does not fetch bodies or attachments. Excerpts and reply drafts stay in page memory; optional AI processing goes only to the authenticated local model.</p>
 {error&&<div className="alert error" role="alert">{error}</div>}{notice&&<div className="alert" role="status">{notice}</div>}
 <label>Subject<input disabled={busy} maxLength={500} value={input.subject} onChange={e=>change('subject',e.target.value)}/></label>
 <label>Optional approved email excerpt<textarea disabled={busy} rows="5" maxLength={4000} value={input.excerpt} onChange={e=>change('excerpt',e.target.value)}/></label>
 <p><strong>Possible {analysis.category.toLowerCase()}</strong>{analysis.urgent?' · Possible urgency signal':''}{analysis.ambiguous?' · Multiple category signals; verify':''}</p><p>{analysis.action}</p>{dates.length>0&&<p>Date/time wording (not a confirmed deadline): {dates.join(' · ')}</p>}
 {matches.length>0&&<div><p>Possible saved-job matches (company and role in subject):</p>{matches.map(j=><button key={j.id} disabled={busy} onClick={()=>{setInput(x=>({...x,role:j.title,company:j.company}));setDraft('');setApproved(false);}}>{j.company} — {j.title}</button>)}</div>}
 <button disabled={busy||!input.subject.trim()} onClick={()=>onReminder({title:input.subject.slice(0,200),company:input.company,kind:analysis.category==='Interview'?'Interview':analysis.category==='Assessment'?'Assessment':'Follow-up'})}>Prepare reminder (confirm date below)</button>
 <label>Role (optional)<input disabled={busy} maxLength={200} value={input.role} onChange={e=>change('role',e.target.value)}/></label>
 <label>Company (optional)<input disabled={busy} maxLength={150} value={input.company} onChange={e=>change('company',e.target.value)}/></label>
 <label>Your name (optional)<input disabled={busy} maxLength={100} value={input.name} onChange={e=>change('name',e.target.value)}/></label>
 <label>Reply purpose<select disabled={busy} value={input.intent} onChange={e=>change('intent',e.target.value)}>{Object.entries(INTENTS).map(([k,v])=><option value={k} key={k}>{v}</option>)}</select></label>
 <div className="actions"><button disabled={busy} onClick={()=>generate(false)}>Draft from template</button><button className="primary" disabled={busy} onClick={()=>generate(true)}>{busy?'Preparing…':'Draft with local AI'}</button><button disabled={busy} onClick={()=>{setInput(blank);setDraft('');setApproved(false);setError('');setNotice('');}}>Clear studio</button></div>
 <label>Editable reply<textarea rows="8" disabled={busy} maxLength={10000} value={draft} onChange={e=>{setDraft(e.target.value);setApproved(false);}}/></label>
 <label className="prep-check"><input type="checkbox" disabled={busy||!draft.trim()} checked={approved} onChange={e=>setApproved(e.target.checked)}/>I verified the sender, message and every claim; I will review again before sending.</label>
 <div className="actions"><button disabled={busy||!approved||!draft.trim()} onClick={copy}>Copy reviewed reply</button><a href="https://mail.google.com/" target="_blank" rel="noreferrer">Open Gmail ↗</a></div>
 </section>;
}
