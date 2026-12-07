import React,{useState} from 'react';
import {CHECKS,QUESTIONS,evidenceFor,recommendations,screeningDraft,prepPrompt} from './preparation.js';
import {draftLetter} from './logic.js';
const KEY='hireagent.preparation.v1';
function read(){try{const v=JSON.parse(localStorage.getItem(KEY)||'{}');return v&&typeof v==='object'&&!Array.isArray(v)?v:{};}catch{return {};}}
export default function PreparationWorkspace({jobs,profile,selectJob,saveLetter}){
 const ranked=recommendations(jobs,profile);
 const [selected,setSelected]=useState('');
 const job=ranked.find(r=>String(r.job.id)===selected)?.job||ranked[0]?.job;
 const item=ranked.find(r=>r.job.id===job?.id);
 const [saved,setSaved]=useState(read);
 const [notice,setNotice]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 const key=job?String(job.id):'';
 const record=saved[key]||{};
 const questions=record.questions||QUESTIONS;
 const answers=record.answers||{};
 const checks=record.checks||[];
 function persist(patch){
  if(!job)return;
  const next={...saved,[key]:{...record,...patch}};
  try{localStorage.setItem(KEY,JSON.stringify(next));setSaved(next);setError('');}catch{setError('Unable to save locally. Browser storage may be full.');}
 }
 function changeQuestion(i,v){const next=[...questions];next[i]=v;persist({questions:next,answers:{...answers,[i]:''}});}
 function generate(i){try{persist({answers:{...answers,[i]:screeningDraft(job,profile,questions[i])}});setNotice('Review the suggested answer before using it.');}catch(e){setError(e.message);}}
 async function copyPrompt(){
  setError('');try{const prompt=prepPrompt(job,profile,questions.filter(q=>q.trim()));await navigator.clipboard.writeText(prompt);setNotice('AI prompt copied. Paste into ChatGPT only if you want to share these approved facts with it.');}catch(e){setError(e.message);}
 }
 async function saveDraft(){
  setError('');setBusy(true);
  try{const letter=record.letter??draftLetter(job,profile);if(!letter.trim()||letter.length>10000)throw new Error('Enter a letter between 1 and 10,000 characters.');if(job.draft&&job.draft!==letter&&!confirm('Replace the existing application draft for this job?'))return;await saveLetter(job.id,letter);setNotice('Cover letter saved in the application queue.');}catch(e){setError(e.message);}finally{setBusy(false);}
 }
 return <div className="preparation-workspace">
 {error&&<div className="alert error" role="alert">{error}</div>}{notice&&<div className="alert" role="status">{notice}</div>}
 <section className="panel form"><h2>Recommended for review</h2><p>Ranked by job-title fit and saved resume skill overlap (60/40 when both are available). Scores are heuristics, not hiring chances. Check each original listing for eligibility and freshness.</p>
 {!ranked.length&&<p>No reviewable jobs. Discover jobs or import verified listings first.</p>}
 {ranked.slice(0,10).map(r=><button key={r.job.id} className={'prep-job '+(job?.id===r.job.id?'active':'')} onClick={()=>{setSelected(String(r.job.id));setNotice('');setError('');}}><span><strong>{r.job.title}</strong><small>{r.job.company} · {r.job.location}</small></span><span className="job-score">{r.rank}/100</span></button>)}
 {ranked.length>10&&<label>All reviewable jobs<select value={key} onChange={e=>{setSelected(e.target.value);setNotice('');setError('');}}>{ranked.map(r=><option key={r.job.id} value={r.job.id}>{r.job.title} — {r.job.company}</option>)}</select></label>}
 </section>
 {job&&<><section className="panel form bulk-import"><h2>Prepare: {job.title}</h2><p>{job.company} · {job.location}</p><div className="actions"><a className="link" href={job.url} target="_blank" rel="noreferrer">Open original listing ↗</a><button onClick={()=>selectJob(job)}>Open application queue</button></div>
 {!profile.trim()&&<div className="alert">Save approved resume facts in Settings to generate drafts.</div>}
 <h2>Resume evidence</h2><p>Matched keywords: {item.match.matched.join(', ')||'None detected'}</p><p>Not found in your facts: {item.match.missing.join(', ')||'None detected'}</p>
 {evidenceFor(job,profile).map((line,i)=><p className="evidence-line" key={i}>{line}</p>)}
 <h2>Cover letter draft</h2><textarea aria-label="Cover letter draft" rows="9" maxLength={10000} value={record.letter??job.draft??''} onChange={e=>persist({letter:e.target.value})}/>
 <div className="actions"><button disabled={!profile.trim()||busy} onClick={()=>{try{persist({letter:draftLetter(job,profile)});setNotice('Template created. Review it before saving.');}catch(e){setError(e.message);}}}>Generate local template</button><button className="primary" disabled={busy||!(record.letter??job.draft??'').trim()} onClick={saveDraft}>Save to application</button></div>
 <h2>AI-assisted preparation</h2><p>Copy the prompt to your existing ChatGPT session. It includes the approved facts, listing and your questions. Review the generated text, then paste it into the draft fields. No AI API or automatic transmission is used.</p><div className="actions"><button disabled={!profile.trim()} onClick={copyPrompt}>Copy complete AI prompt</button><a className="link" href="https://chatgpt.com/" target="_blank" rel="noreferrer">Open ChatGPT ↗</a></div>
 </section>
 <section className="panel form bulk-import"><h2>Screening questions</h2><p>Editable questions and local answer drafts. Unknown eligibility, salary and availability must be answered by you.</p>
 {questions.map((q,i)=><div className="mail-row" key={i}><label>Question {i+1}<input value={q} maxLength={500} onChange={e=>changeQuestion(i,e.target.value)}/></label><textarea aria-label={'Answer '+(i+1)} rows="4" maxLength={3000} value={answers[i]||''} onChange={e=>persist({answers:{...answers,[i]:e.target.value}})}/><div className="actions"><button disabled={!q.trim()||!profile.trim()} onClick={()=>generate(i)}>Suggest evidence</button><button disabled={!answers[i]} onClick={async()=>{try{await navigator.clipboard.writeText(answers[i]);setNotice('Answer copied.');}catch{setError('Clipboard unavailable. Select and copy the text manually.');}}}>Copy answer</button></div></div>)}
 <button disabled={questions.length>=20} onClick={()=>persist({questions:[...questions,'']})}>Add question</button>
 <h2>Before applying ({checks.filter(Boolean).length}/{CHECKS.length})</h2>
 {CHECKS.map((c,i)=><label className="prep-check" key={c}><input type="checkbox" checked={!!checks[i]} onChange={e=>{const next=[...checks];next[i]=e.target.checked;persist({checks:next});}}/>{c}</label>)}
 <p className="muted">Checklist and screening drafts are stored only in this browser. Checking all items does not submit an application or change its status.</p>
 </section></>}
 </div>;
}
