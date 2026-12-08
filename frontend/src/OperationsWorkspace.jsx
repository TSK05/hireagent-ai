import React,{useState,useRef,useEffect} from 'react';
import {localRequest} from './localAi.js';
import {readLocal,FRESH_KEY} from './daily.js';
import {batchCandidates,draftBatch,browserBackup} from './operations.js';
export default function OperationsWorkspace({jobs,profile,online,saveLetter,refresh}){
 const [health,setHealth]=useState('Not checked'),[busy,setBusy]=useState(false),[results,setResults]=useState([]),[notice,setNotice]=useState(''),[error,setError]=useState('');
 const stop=useRef(false);
 useEffect(()=>()=>{stop.current=true;},[]);
 const candidates=batchCandidates(jobs,profile,readLocal(FRESH_KEY,{}));
 async function check(){
  setBusy(true);setError('');
  try{const r=await localRequest('status');setHealth(r.authenticated?'Auth required · model reachable':'Not authenticated');}catch(e){setHealth('Unavailable / unsecured');setError(e.message);}finally{setBusy(false);}
 }
 async function generate(){
  if(!profile.trim()||!candidates.length||busy)return;
  if(results.length&&!confirm('Replace the unsaved batch results?'))return;
  setBusy(true);setError('');setNotice('');setResults([]);stop.current=false;
  try{await draftBatch(candidates,profile,r=>setResults(old=>[...old,{...r,approved:false}]),()=>stop.current);if(!stop.current)setNotice('Batch ended. Review each draft before saving.');}finally{setBusy(false);}
 }
 function edit(id,patch){setResults(old=>old.map(r=>r.job.id===id?{...r,...patch}:r));}
 async function save(r){
  if(!r.approved||!r.text.trim()||busy)return;
  setBusy(true);setError('');try{const j=jobs.find(x=>x.id===r.job.id);if(!j||!['REVIEW','READY'].includes(j.status))throw new Error('Job is no longer in the review queue.');if(j.draft?.trim()&&!confirm('Replace the existing saved draft?'))return;await saveLetter(j.id,r.text);edit(j.id,{saved:true,approved:false});setNotice('Reviewed draft saved.');}catch(e){setError(e.message);}finally{setBusy(false);}
 }
 function backup(){
  if(!confirm('Download a private, unencrypted backup of your browser applicant details, resume facts, drafts and history? Store securely.'))return;
  try{const blob=new Blob([JSON.stringify(browserBackup(localStorage),null,2)],{type:'application/json'});const u=URL.createObjectURL(blob);const a=document.createElement('a');a.href=u;a.download='hireagent-browser-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);setNotice('Browser backup download requested.');}catch(e){setError(e.message);}
 }
 return <div>{error&&<div className="alert error" role="alert">{error}</div>}{notice&&<div className="alert" role="status">{notice}</div>}
 <section className="panel form"><h2>System health</h2><p>Frontend: running (this page loaded).</p><p>Backend and database read: {online?'Last job read succeeded':'Unavailable / not checked'}</p><p>Local AI: {health}</p><div className="actions"><button disabled={busy} onClick={refresh}>Refresh job connection</button><button disabled={busy} onClick={check}>Check secured AI</button></div><p>Keep all services on loopback. V10 refuses unsecured model generation.</p></section>
 <section className="panel form bulk-import"><h2>Daily draft batch</h2><p>Up to three prioritized, recently listed jobs without saved letters. Open Daily to refresh supported boards first. Drafting runs only when you click Generate. It does not apply, submit or automatically save anything.</p>
 {candidates.map(({job,fit})=><p key={job.id}>{job.title} — {job.company} · {fit.reason}</p>)}
 {!candidates.length&&<p>No eligible batch candidates. Check listing freshness or prepare jobs individually.</p>}
 <div className="actions"><button className="primary" disabled={busy||!online||!profile.trim()||!candidates.length} onClick={generate}>Generate review-only batch</button>{busy&&<button onClick={()=>{stop.current=true;setNotice('Stopping after the current request.');}}>Stop batch</button>}</div>
 {results.map(r=><div key={r.job.id} className="mail-row"><h3>{r.job.title} — {r.job.company}</h3>{r.error?<p>{r.error}</p>:<><textarea rows="8" maxLength={10000} value={r.text} disabled={busy} onChange={e=>edit(r.job.id,{text:e.target.value,approved:false,saved:false})}/>{r.truncated&&<p>Token limit reached; check completeness.</p>}<label className="prep-check"><input type="checkbox" checked={r.approved} disabled={busy} onChange={e=>edit(r.job.id,{approved:e.target.checked})}/>I verified this draft against the original listing and my facts.</label><button disabled={busy||!r.approved||!r.text.trim()||r.saved} onClick={()=>save(r)}>{r.saved?'Saved':'Save reviewed draft'}</button></>}</div>)}
 </section>
 <section className="panel form bulk-import"><h2>Backup and recovery</h2><p>Database backup (Terminal, repository root): <code>bash scripts/backup-db.sh</code>. The script checks the archive catalog, not a full restore. Do not overwrite your current database to test it.</p><p>Browser backup includes private profile and application data, but not Gmail tokens, resume attachments or the AI key. Keep the file private. No automatic restore or overwrite is performed.</p><button disabled={busy} onClick={backup}>Download browser backup</button></section>
 </div>;
}
