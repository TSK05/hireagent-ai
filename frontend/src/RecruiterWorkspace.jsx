import React,{useEffect,useState,useRef} from 'react';
import {loadGoogle,connect,validClientId,fetchRecruiterMail,dueState} from './gmail.js';

const KEY='hireagent.reminders.v1';
const blank={company:'',title:'',date:'',kind:'Follow-up',notes:''};
function readSaved(){try{const rows=JSON.parse(localStorage.getItem(KEY)||'[]');return Array.isArray(rows)?rows.filter(r=>r&&typeof r.id==='string'&&typeof r.title==='string'):[];}catch{return [];}}
function today(){const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');}
export default function RecruiterWorkspace(){
 const [clientId,setClientId]=useState(()=>localStorage.getItem('hireagent.googleClientId')||'');
 const [ready,setReady]=useState(false),[auth,setAuth]=useState(null),[mail,setMail]=useState([]),[busy,setBusy]=useState(false),[info,setInfo]=useState(''),[error,setError]=useState('');
 const [rows,setRows]=useState(readSaved),[form,setForm]=useState(blank),[clock,setClock]=useState(today);
 const live=useRef(true);
 useEffect(()=>{live.current=true;const t=setInterval(()=>setClock(today()),60000);return()=>{live.current=false;clearInterval(t);};},[]);
 function save(next){try{localStorage.setItem(KEY,JSON.stringify(next));setRows(next);}catch{setError('Unable to save on this browser.');}}
 async function enable(){setError('');if(!validClientId(clientId)){setError('Enter your Web OAuth client ID first.');return;}setBusy(true);try{await loadGoogle();localStorage.setItem('hireagent.googleClientId',clientId.trim());setReady(true);setInfo('Google sign-in is ready. Click Connect Gmail.');}catch(e){setError(e.message);}finally{setBusy(false);}}
 function signIn(){setError('');setInfo('');setMail([]);setAuth(null);setBusy(true);try{connect(clientId,a=>{if(live.current){setAuth(a);setBusy(false);setInfo('Connected for this page session. Click Fetch recruiter emails.');}},e=>{if(live.current){setBusy(false);setError(e);}});}catch(e){setBusy(false);setError(e.message);}}
 function disconnect(){const token=auth?.token;setAuth(null);setMail([]);setInfo('Disconnected locally.');if(token)window.google?.accounts?.oauth2?.revoke(token,r=>{if(live.current)setInfo(r?.successful===false?'Disconnected locally. Revoke access in Google Account settings if needed.':'Disconnected; Google revoke request completed.');});}
 async function fetchMail(){setError('');setInfo('');if(!auth||auth.expires<=Date.now()){setAuth(null);setMail([]);setError('Connect Gmail again to refresh expired authorization.');return;}setBusy(true);try{const r=await fetchRecruiterMail(auth.token);if(live.current){setMail(r.messages);setInfo(r.messages.length+' possible recruiter messages found.'+(r.failed?' '+r.failed+' could not be read.':'')+(r.more?' More results exist; only the first 25 are fetched.':''));}}catch(e){if(live.current)setError(e.message);}finally{if(live.current)setBusy(false);}}
 function add(e){e.preventDefault();if(!form.title.trim()||!form.date)return;const row={...form,title:form.title.trim(),company:form.company.trim(),id:crypto.randomUUID(),done:false};save([...rows,row]);setForm(blank);}
 const pending=rows.filter(r=>!r.done).sort((a,b)=>a.date.localeCompare(b.date));
 const completed=rows.filter(r=>r.done);
 return <div className="recruiter-workspace">
 {error&&<div className="alert error" role="alert">{error}</div>}{info&&<div className="alert" role="status">{info}</div>}
 <section className="panel form"><h2>Gmail recruiter inbox</h2><p>Optional read-only connection to your own Gmail. Searches recent subject lines and reads sender, subject and received date only. No email bodies, attachments, sending, deletion or automatic job status changes.</p>
 <details><summary>One-time Google setup</summary><p>In <a href="https://console.cloud.google.com/" target="_blank" rel="noreferrer">Google Cloud Console</a>, create a project, enable Gmail API, configure Google Auth Platform for an external testing app, add your own Gmail address as a test user, then create a Web application OAuth client. Add http://localhost and http://localhost:5173 under Authorized JavaScript origins. Paste the client ID below, never the secret.</p><p>Use the dashboard at http://localhost:5173. Read-only is a restricted Gmail scope; Google consent and testing limits may apply.</p></details>
 <label>Google OAuth client ID<input value={clientId} disabled={busy||!!auth} onChange={e=>{setClientId(e.target.value);setReady(false);}} placeholder="…apps.googleusercontent.com"/></label>
 <div className="actions"><button disabled={busy||!!auth||!clientId.trim()} onClick={enable}>Enable Google sign-in</button><button disabled={busy||!ready||!!auth} onClick={signIn}>Connect Gmail</button><button className="primary" disabled={busy||!auth} onClick={fetchMail}>Fetch recruiter emails</button><button disabled={busy||!auth} onClick={disconnect}>Disconnect</button></div>
 <p className="muted">Tokens and search results remain in memory for this page. Only reminders you explicitly save are stored locally. Leaving this page clears the connection; use Disconnect to request revocation.</p>
 {mail.map(m=><div className="mail-row" key={m.id}><strong>{m.subject}</strong><p>{m.from} · {m.received?new Date(m.received).toLocaleString():'Date unknown'}</p><span className="pill">{m.category}</span><p><button onClick={()=>setForm({...blank,title:m.subject.slice(0,200),kind:m.category.includes('interview')?'Interview':'Follow-up'})}>Prepare reminder</button></p></div>)}
 <a className="link" href="https://mail.google.com/" target="_blank" rel="noreferrer">Open Gmail to verify full messages ↗</a>
 </section>
 <section className="panel form bulk-import"><h2>Interview & follow-up tracker</h2><p>Reminders are local to this browser and display due dates here; they do not send push notifications or emails.</p>
 <form onSubmit={add}><label>Company<input maxLength={150} value={form.company} onChange={e=>setForm({...form,company:e.target.value})}/></label><label>Title / action<input required maxLength={200} value={form.title} onChange={e=>setForm({...form,title:e.target.value})}/></label><label>Type<select value={form.kind} onChange={e=>setForm({...form,kind:e.target.value})}>{['Follow-up','Interview','Assessment','Application deadline'].map(k=><option key={k}>{k}</option>)}</select></label><label>Due date<input required type="date" value={form.date} onChange={e=>setForm({...form,date:e.target.value})}/></label><label>Notes (optional)<textarea maxLength={2000} rows="3" value={form.notes} onChange={e=>setForm({...form,notes:e.target.value})}/></label><button className="primary" type="submit">Save reminder</button></form>
 <h2>Upcoming & overdue ({pending.length})</h2>{!pending.length&&<p>No pending reminders.</p>}
 {[...pending,...completed].map(r=><div className="mail-row" key={r.id}><strong>{r.title}</strong><p>{r.company||'Company not specified'} · {r.kind} · {r.date}</p><span className="pill">{r.done?'Completed':dueState(r.date,clock)}</span>{r.notes&&<p style={{whiteSpace:'pre-wrap'}}>{r.notes}</p>}<div className="actions"><button onClick={()=>save(rows.map(x=>x.id===r.id?{...x,done:!x.done}:x))}>{r.done?'Reopen':'Mark complete'}</button><button onClick={()=>{if(confirm('Remove this reminder?'))save(rows.filter(x=>x.id!==r.id));}}>Remove</button></div></div>)}
 </section></div>;
}
