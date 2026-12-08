import React,{useState} from 'react';
import {MODES,aiInput,jobEvidence,localRequest,manualQuestion} from './localAi.js';
import {draftLetter} from './logic.js';
import {screeningDraft,recommendations,prepPrompt} from './preparation.js';
export default function LocalAiWorkspace({jobs,profile,saveLetter,selectJob}){
 const ranked=recommendations(jobs,profile);
 const [selected,setSelected]=useState(''),[mode,setMode]=useState('letter'),[question,setQuestion]=useState('');
 const [output,setOutput]=useState(''),[source,setSource]=useState(''),[connection,setConnection]=useState('Not checked');
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState(''),[approved,setApproved]=useState(false);
 const job=ranked.find(r=>String(r.job.id)===selected)?.job||ranked[0]?.job;
 const evidence=job?jobEvidence(job,profile):null;
 function reset(){setOutput('');setSource('');setApproved(false);setError('');setNotice('');}
 async function run(fn){setBusy(true);setError('');setNotice('');try{await fn();}catch(e){setError(e.message);}finally{setBusy(false);}}
 function fallback(){
  if(mode==='letter')return draftLetter(job,profile);
  if(mode==='answer')return screeningDraft(job,profile,question);
  return mode==='analysis'?'Entry-level signal: '+evidence.fit.reason+'\nMatched keywords: '+(evidence.matched.join(', ')||'None')+'\nMissing keywords: '+(evidence.missing.join(', ')||'None')+'\nVerify original listing, requirements and eligibility.':'Relevant approved evidence:\n'+(evidence.evidence.join('\n')||'No matching evidence found.')+'\nEmphasize relevant verified projects and training. Do not claim missing skills; study them if needed.';
 }
 return <div>
 {error&&<div className="alert error" role="alert">{error}</div>}{notice&&<div className="alert" role="status">{notice}</div>}
 <section className="panel form"><h2>Local AI connection</h2><p>Optional llama.cpp-compatible server at 127.0.0.1:8081. No cloud AI endpoint is contacted. Start the secured model using bash scripts/start-ai.sh from the repository root. The application remains usable without one. Small CPU models may be slow and inaccurate.</p><p><strong>{connection}</strong></p><button disabled={busy} onClick={()=>run(async()=>{setConnection('Checking…');try{const r=await localRequest('status');setConnection('Auth required · Connected: '+r.model);}catch(e){setConnection('Not connected');throw e;}})}>Check local model</button></section>
 <section className="panel form bulk-import"><h2>AI application studio</h2>{!job?<p>No reviewable jobs available.</p>:<>
 <label>Job<select disabled={busy} value={String(job.id)} onChange={e=>{setSelected(e.target.value);reset();}}>{ranked.map(({job:j})=><option key={j.id} value={j.id}>{j.title} — {j.company}</option>)}</select></label>
 <label>Task<select disabled={busy} value={mode} onChange={e=>{setMode(e.target.value);reset();}}>{Object.entries(MODES).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
 {mode==='answer'&&<label>Screening question<input disabled={busy} maxLength={500} value={question} onChange={e=>{setQuestion(e.target.value);reset();}}/></label>}
 <h2>Evidence and fit</h2><p>{evidence.fit.reason} · {evidence.score===null?'No skill score':evidence.score+'% keyword overlap (not hiring probability)'}</p><p>Matched: {evidence.matched.join(', ')||'None'}</p><p>Not found in facts: {evidence.missing.join(', ')||'None'}</p>{evidence.evidence.map((x,i)=><p className="evidence-line" key={i}>{x}</p>)}
 <p>Generation sends approved resume facts and a bounded excerpt of the job description to the local server only. Review the original full description. Never trust generated claims without checking.</p>
 <div className="actions"><button className="primary" disabled={busy||!profile.trim()||(mode==='answer'&&(!question.trim()||manualQuestion(question)))} onClick={()=>run(async()=>{if(output&&!confirm('Replace the current studio draft?'))return;const r=await localRequest('generate',aiInput(job,profile,mode,question));setOutput(r.text);setSource('Local model draft');setApproved(false);setNotice(r.truncated?'Output reached the token limit. Review for incomplete text.':'Generated. Verify every claim before using.');})}>{busy?'Working…':'Generate with local AI'}</button><button disabled={busy||!profile.trim()||(mode==='answer'&&!question.trim())} onClick={()=>run(async()=>{if(output&&!confirm('Replace the current studio draft?'))return;setOutput(fallback());setSource('Deterministic template / evidence');setApproved(false);})}>Use template fallback</button><button disabled={busy||!profile.trim()} onClick={()=>run(async()=>{await navigator.clipboard.writeText(prepPrompt(job,profile,mode==='answer'?[question]:[]));setNotice('Prompt copied for optional manual ChatGPT use.');})}>Copy ChatGPT prompt</button></div>
 {mode==='answer'&&manualQuestion(question)&&<p className="muted">This question requires your own confirmed answer; local AI generation is disabled.</p>}
 <label>{source||'Editable output'}<textarea rows="12" maxLength={10000} disabled={busy} value={output} onChange={e=>{setOutput(e.target.value);setApproved(false);}}/></label>
 <label className="prep-check"><input type="checkbox" disabled={busy||!output.trim()} checked={approved} onChange={e=>setApproved(e.target.checked)}/>I checked this draft against the original listing and approved resume facts.</label>
 <div className="actions"><button disabled={busy||!approved||!output.trim()} onClick={()=>run(async()=>{await navigator.clipboard.writeText(output);setNotice('Reviewed output copied.');})}>Copy reviewed output</button>{mode==='letter'&&<button className="primary" disabled={busy||!approved||!output.trim()} onClick={()=>run(async()=>{if(job.draft&&!confirm('Replace the saved cover letter for this job?'))return;await saveLetter(job.id,output);setNotice('Reviewed letter saved to Jobs.');})}>Save reviewed letter</button>}<button disabled={busy} onClick={()=>selectJob(job)}>Open job queue</button></div>
 </>}</section>
 </div>;
}
