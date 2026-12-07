import React,{useState,useEffect,useRef} from 'react';
import {FRESH_KEY,GOAL_KEY,readLocal,dayKey,checkGroups,fetchFeed,feedIds,dailyStats,leverRows,prioritized} from './daily.js';
export default function DailyWorkspace({jobs,profile,online,selectJob,importJob,refresh}){
 const [cache,setCache]=useState(()=>readLocal(FRESH_KEY,{}));
 const [goal,setGoal]=useState(()=>Math.max(1,Math.min(20,Number(readLocal(GOAL_KEY,5))||5)));
 const [day,setDay]=useState(dayKey),[busy,setBusy]=useState(false),[notice,setNotice]=useState(''),[error,setError]=useState('');
 const [board,setBoard]=useState(''),[company,setCompany]=useState(''),[region,setRegion]=useState('lever'),[rows,setRows]=useState([]),[checked,setChecked]=useState([]);
 const running=useRef(false),alive=useRef(true);
 const stats=dailyStats(jobs,readLocal('hireagent.submissions.v1',{}),day);
 const ranked=prioritized(jobs,profile,cache);
 useEffect(()=>{alive.current=true;const id=setInterval(()=>setDay(dayKey()),60000);return()=>{alive.current=false;clearInterval(id);};},[]);
 async function recheck(force=false){
  if(running.current)return;
  const groups=checkGroups(jobs,readLocal(FRESH_KEY,{}),force);if(!groups.length){if(force)setNotice('No supported reviewable job URLs need checking.');return;}
  running.current=true;setBusy(true);setError('');
  let next={...readLocal(FRESH_KEY,{})},count=0,missing=0,unknown=0;
  try{
   for(const [key,items] of groups){
    let ids=null;try{ids=feedIds(items[0].ref.provider,await fetchFeed(key));}catch{}
    for(const {job,ref} of items){const state=!ids?'unknown':ids.has(ref.id)?'listed':'missing';next[String(job.id)]={url:job.url,state,checkedAt:Date.now()};count++;if(state==='missing')missing++;if(state==='unknown')unknown++;}
    if(!alive.current)break;
   }
   localStorage.setItem(FRESH_KEY,JSON.stringify(next));if(alive.current){setCache(next);setNotice('Checked '+count+' saved jobs: '+missing+' no longer listed; '+unknown+' unknown. No application statuses changed.');}
  }catch(e){if(alive.current)setError(e.message);}finally{running.current=false;if(alive.current)setBusy(false);}
 }
 useEffect(()=>{if(online&&jobs.length)recheck(false);},[online,jobs]);
 async function scan(){
  if(running.current)return;setError('');setRows([]);setChecked([]);
  const token=board.trim();if(!/^[\w-]{1,100}$/.test(token)||!company.trim()){setError('Enter a verified Lever board token and employer name.');return;}
  running.current=true;setBusy(true);
  try{const result=leverRows(await fetchFeed(region+'/'+token),token,company.trim(),region).filter(r=>!jobs.some(j=>j.url===r.job.url));if(alive.current){setRows(result);setNotice(result.length+' potential matches. Review employer, experience and location before importing.');}}
  catch(e){if(alive.current)setError(e.message);}finally{running.current=false;if(alive.current)setBusy(false);}
 }
 async function save(){
  if(!online||running.current||!checked.length)return;
  running.current=true;setBusy(true);let n=0,duplicates=0,failed=0;
  try{for(const i of checked.slice(0,10)){try{await importJob(rows[i].job);n++;}catch(e){if(e.status===409)duplicates++;else failed++;}}await refresh();if(alive.current){setRows([]);setChecked([]);setNotice(n+' imported, '+duplicates+' duplicates, '+failed+' failed.');}}
  finally{running.current=false;if(alive.current)setBusy(false);}
 }
 return <div className="daily-workspace">
 {error&&<div role="alert" className="alert error">{error}</div>}{notice&&<div role="status" className="alert">{notice}</div>}
 <section className="panel form"><h2>Daily application target</h2><p>{day} · India time. Only explicitly recorded submission dates count; no invented activity.</p><div className="stats"><div className="stat"><span>Submitted today</span><strong>{stats.submitted}/{goal}</strong></div><div className="stat"><span>Ready to apply</span><strong>{stats.ready}</strong></div><div className="stat"><span>Needs review</span><strong>{stats.review}</strong></div><div className="stat"><span>Interviews</span><strong>{stats.interview}</strong></div></div><progress max={goal} value={Math.min(goal,stats.submitted)} style={{width:'100%'}}/><label>Daily goal<select value={goal} onChange={e=>{const v=Number(e.target.value);try{localStorage.setItem(GOAL_KEY,JSON.stringify(v));setGoal(v);}catch{setError('Unable to save goal.');}}}>{Array.from({length:20},(_,i)=><option key={i+1}>{i+1}</option>)}</select></label></section>
 <section className="panel form bulk-import"><h2>Freshness &amp; priority queue</h2><p>Automatically checks up to 10 supported public boards when this page opens, with a six-hour cache. A missing posting is a warning, not definitive proof of closure; errors and unsupported URLs remain unknown. No jobs are deleted or automatically skipped.</p><button disabled={busy||!online} onClick={()=>recheck(true)}>{busy?'Checking…':'Recheck saved listings'}</button>
 {ranked.length===0&&<p>No jobs awaiting review.</p>}
 {ranked.map(({job,fit,fresh,match})=><div className="mail-row" key={job.id}><strong>{job.title}</strong><p>{job.company} · {job.location}</p><p><span className="pill">{fit.reason}</span> {match!==null&&<span className="pill">{match}% skill overlap</span>}</p><p>{fresh?({listed:'Listed on public board',missing:'No longer listed — verify before applying',unknown:'Check inconclusive'}[fresh.state])+' · '+new Date(fresh.checkedAt).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'}):'Not checked / unsupported URL'}</p><button onClick={()=>selectJob(job)}>Review job</button></div>)}
 </section>
 <section className="panel form bulk-import"><h2>Discover from Lever</h2><p>Enter a verified employer's public Lever site token, e.g. the company slug in jobs.lever.co/slug. Only relevant India / explicitly worldwide roles are shortlisted. Entry signals are heuristic. No employer is assumed or invented.</p><label>Employer name<input disabled={busy} value={company} maxLength={150} onChange={e=>setCompany(e.target.value)}/></label><label>Board token<input disabled={busy} value={board} maxLength={100} onChange={e=>setBoard(e.target.value)}/></label><label>Provider<select disabled={busy} value={region} onChange={e=>setRegion(e.target.value)}><option value="lever">Lever global</option><option value="lever-eu">Lever EU</option></select></label><button disabled={busy} onClick={scan}>Preview public jobs</button>
 {rows.map((r,i)=><label className="prep-check" key={r.job.url}><input type="checkbox" disabled={busy||(!checked.includes(i)&&checked.length>=10)} checked={checked.includes(i)} onChange={e=>setChecked(old=>e.target.checked?[...old,i]:old.filter(x=>x!==i))}/><span>{r.job.title} · {r.job.location} — {r.fit.reason} <a href={r.job.url} target="_blank" rel="noreferrer">Listing ↗</a></span></label>)}
 <button className="primary" disabled={busy||!online||!checked.length} onClick={save}>Import selected ({checked.length}/10)</button></section>
 </div>;
}
