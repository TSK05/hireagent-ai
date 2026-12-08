import React,{useEffect,useState} from 'react';
async function request(action,body){
 const r=await fetch('/briefing/'+action,{method:body?'POST':'GET',headers:{'X-HireAgent-Local':'1','Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});
 const data=await r.json();if(!r.ok)throw Error(data.message||'Briefing request failed');return data;
}
export default function BriefingWorkspace({jobs,profile,online,saveLetter,refresh,selectJob}){
 const [state,setState]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const [edits,setEdits]=useState({}),[approved,setApproved]=useState({});
 useEffect(()=>{let active=true;async function poll(){try{const s=await request('status');if(active)setState(s);}catch{if(active)setError('Briefing service unavailable. Restart Vite after updating.');}}void poll();const timer=setInterval(poll,5000);return()=>{active=false;clearInterval(timer);};},[]);
 const runId=state?.report?.startedAt||state?.report?.finishedAt||'';
 useEffect(()=>{setEdits({});setApproved({});},[runId]);
 async function action(fn){setBusy(true);setError('');setNotice('');try{await fn();}catch(e){setError(e.message);}finally{setBusy(false);}}
 async function enable(){
  if(!profile.trim())throw Error('Save approved facts in Settings first.');
  if(!confirm('Allow daily local preparation using this approved resume facts snapshot? It and the latest briefing are stored privately, but not encrypted, under ~/.hireagent. No applications are submitted.'))return;
  setState(await request('config',{enabled:true,facts:profile}));setNotice('Schedule enabled. Update the snapshot here whenever your approved facts change.');
 }
 async function disable(){
  if(!confirm('Disable automatic preparation and delete the saved facts snapshot and briefing? Saved application letters in Jobs remain unchanged.'))return;
  setState(await request('config',{enabled:false}));setNotice('Schedule disabled. An in-flight local request may finish, but its result is discarded.');
 }
 async function save(row,text){
  if(!approved[row.id]||!text.trim())return;
  const latest=await fetch('/api/jobs',{headers:{'X-HireAgent-Local':'1'}});
  if(!latest.ok)throw Error('Could not refresh saved jobs.');
  const j=(await latest.json()).find(x=>x.id===row.id&&x.url===row.url);
  if(!j||!['REVIEW','READY'].includes(j.status))throw Error('Job is no longer in the review queue.');
  if(j.draft?.trim()&&!confirm('Replace the existing saved letter?'))return;
  await saveLetter(row.id,text);await refresh();setApproved(a=>({...a,[row.id]:false}));setNotice('Reviewed letter saved.');
 }
 const report=state?.report;
 return <div>{error&&<div role="alert" className="alert error">{error}</div>}{notice&&<div role="status" className="alert">{notice}</div>}
 <section className="panel form"><h2>Morning preparation</h2><p>Runs once per India calendar day at or after 8:15 AM while the local Vite server is running, following the existing backend discovery schedule. If your Mac is asleep or off, it cannot run until services resume. No application or email is sent.</p><p><strong>{state?.enabled?'Enabled':state?'Disabled':'Checking…'}</strong> · {state?.running?'Preparing now':'Idle'}</p>{state?.problem&&<p>{state.problem}</p>}<div className="actions"><button disabled={!state||busy||state.running||!profile.trim()} className="primary" onClick={()=>action(enable)}>{state?.enabled?'Update approved facts snapshot':'Enable daily preparation'}</button><button disabled={!state?.enabled||busy} onClick={()=>action(disable)}>Disable &amp; clear private briefing</button><button disabled={!state?.enabled||state.running||busy||!online} onClick={()=>action(async()=>{setState(await request('run',{}));setNotice('Briefing started. Results refresh automatically.');})}>Run briefing now</button></div></section>
 <section className="panel form bulk-import"><h2>Latest briefing</h2>{!report?<p>No briefing yet.</p>:<><p>{report.day} · {report.status}</p><p>{report.scanned??0} checked · {report.missing??0} missing from board · {report.unknown??0} inconclusive · {report.shortlist?.length??0} shortlisted</p>{(report.warnings||[]).map((w,i)=><p key={i} className="muted">{w}</p>)}<p>Only supported public-board listings with an entry-level signal are shortlisted. Verify all requirements and current availability independently.</p>{(report.shortlist||[]).map(row=>{
  const j=jobs.find(x=>x.id===row.id&&x.url===row.url);
  const text=edits[row.id]??row.draft;
  return <div className="mail-row" key={row.id}><h3>{row.title} — {row.company}</h3><p>{row.location} · {row.fit} · {row.match===null?'No skill score':row.match+'% keyword overlap'}</p><a href={row.url} target="_blank" rel="noreferrer">Original listing ↗</a>{j&&<button onClick={()=>selectJob(j)}>Open job</button>}<p>{row.draftStatus}</p>{row.draft&&<><textarea rows="8" maxLength={10000} value={text} onChange={e=>{setEdits(x=>({...x,[row.id]:e.target.value}));setApproved(x=>({...x,[row.id]:false}));}}/><label className="prep-check"><input type="checkbox" checked={!!approved[row.id]} onChange={e=>setApproved(x=>({...x,[row.id]:e.target.checked}))}/>I checked every claim against my approved facts and the original listing.</label><button disabled={busy||!online||!approved[row.id]||!text.trim()} onClick={()=>action(()=>save(row,text))}>Save reviewed draft</button></>}</div>;
 })}</>}</section></div>;
}
