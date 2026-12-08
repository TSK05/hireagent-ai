import React,{useState,useEffect} from 'react';
import {PROFILE_FIELDS,FINAL_CHECKS,PROFILE_KEY,HISTORY_KEY,cleanProfile,applicationFields,reviewableJobs,submissionRecord,historyRows,autofillPacket} from './assisted.js';
import {LABELS} from './logic.js';
function read(key){try{const v=JSON.parse(localStorage.getItem(key)||'{}');return v&&typeof v==='object'&&!Array.isArray(v)?v:{};}catch{return {};}}
function today(){const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');}
export default function AssistedWorkspace({jobs,markApplied,selectJob,online}){
 const [profile,setProfile]=useState(()=>read(PROFILE_KEY)),[edit,setEdit]=useState(()=>read(PROFILE_KEY));
 const [records,setRecords]=useState(()=>read(HISTORY_KEY));
 const [selected,setSelected]=useState(''),[checks,setChecks]=useState([]),[confirmed,setConfirmed]=useState(false);
 const [date,setDate]=useState(today),[method,setMethod]=useState('Employer website'),[notes,setNotes]=useState('');
 const [resume,setResume]=useState(null),[resumeUrl,setResumeUrl]=useState('');
 const [target,setTarget]=useState(''),[includeLetter,setIncludeLetter]=useState(false);
 const [busy,setBusy]=useState(false),[notice,setNotice]=useState(''),[error,setError]=useState('');
 const options=reviewableJobs(jobs);
 const job=options.find(j=>String(j.id)===selected)||options[0];
 const prep=job?read('hireagent.preparation.v1')[String(job.id)]||{}:{};
 const fields=applicationFields(profile);
 useEffect(()=>{setChecks([]);setConfirmed(false);setTarget('');setIncludeLetter(false);setDate(today());setMethod('Employer website');setNotes('');},[job?.id]);
 useEffect(()=>{if(!resume){setResumeUrl('');return;}const u=URL.createObjectURL(resume);setResumeUrl(u);return()=>URL.revokeObjectURL(u);},[resume]);
 function storeProfile(e){e.preventDefault();setError('');try{const next=cleanProfile(edit);localStorage.setItem(PROFILE_KEY,JSON.stringify(next));setProfile(next);setEdit(next);setNotice('Applicant profile saved in this browser.');}catch(e){setError(e.message);}}
 async function copy(v){setError('');try{await navigator.clipboard.writeText(v);setNotice('Copied. Paste into the employer form yourself.');}catch{setError('Clipboard unavailable; select the displayed text and copy manually.');}}
 async function recordSubmission(){
  if(!online||!job||!confirmed||!FINAL_CHECKS.every((_,i)=>checks[i])||busy)return;
  setError('');setNotice('');setBusy(true);
  try{
   if(date>today())throw new Error('Submission date cannot be in the future.');
   const record=submissionRecord(job,date,method,notes);
   await markApplied(job.id);
   const next={...records,[String(job.id)]:record};
   setRecords(next);try{localStorage.setItem(HISTORY_KEY,JSON.stringify(next));setNotice('Confirmed submission recorded. This recording action did not send anything externally.');}catch{setError('Job marked Applied, but the local history date could not be saved.');}
   setConfirmed(false);setChecks([]);
  }catch(e){setError(e.message);}finally{setBusy(false);}
 }
 return <div className="assisted-workspace">
 {error&&<div className="alert error" role="alert">{error}</div>}{notice&&<div className="alert" role="status">{notice}</div>}
 <section className="panel form"><h2>Reusable applicant profile</h2><p>Enter only information you approve for applications. Fields may be left blank. This profile is stored locally in this browser, not encrypted by the app. Do not enter identity documents, passwords or payment data.</p>
 <form onSubmit={storeProfile}><div className="applicant-grid">{PROFILE_FIELDS.map(([key,label,type])=><label key={key}>{label}<input type={type} maxLength={500} value={edit[key]||''} onChange={e=>setEdit({...edit,[key]:e.target.value})}/></label>)}</div><div className="actions"><button className="primary">Save applicant profile</button><button type="button" onClick={()=>{if(confirm('Clear the local applicant profile?')){try{localStorage.removeItem(PROFILE_KEY);setEdit({});setProfile({});setNotice('Applicant profile cleared.');}catch{setError('Unable to clear local profile.');}}}}>Clear profile</button></div></form>
 </section>
 <section className="panel form bulk-import"><h2>Resume selection</h2><p>Select your approved PDF or DOCX from your Mac. The file stays in this page session and is never uploaded to HireAgent or an employer. Choose the same file manually on the employer website.</p>
 <label>Resume file<input type="file" accept=".pdf,.docx" onChange={e=>{const f=e.target.files?.[0];if(f&&(!/\.(pdf|docx)$/i.test(f.name)||f.size>10*1024*1024)){setError('Choose a PDF or DOCX up to 10 MB.');e.target.value='';setResume(null);return;}setResume(f||null);}}/></label>
 {resume&&<p>{resume.name} · {Math.ceil(resume.size/1024)} KB {resumeUrl&&<a href={resumeUrl} download={resume.name}>Download selected copy</a>}</p>}
 </section>
 <section className="panel form bulk-import"><h2>Application form assistant</h2><p>Copy saved answers individually, or export a private packet for the optional Chrome / Firefox extension. V16 can attempt one approved submission on supported forms via the extension; no unattended submission.</p>
 {!job?<p>No reviewable jobs available. Import or discover a job first.</p>:<>
 <label>Job<select disabled={busy} value={String(job.id)} onChange={e=>{setSelected(e.target.value);setNotice('');}}>{options.map(j=><option key={j.id} value={j.id}>{j.title} — {j.company}</option>)}</select></label>
 <div className="actions"><a className="link" href={job.url} target="_blank" rel="noreferrer">Open employer listing ↗</a><button onClick={()=>selectJob(job)}>Open application queue</button></div>
 {fields.map(f=><div className="copy-field" key={f.key}><div><strong>{f.label}</strong><p>{f.value||'Not provided — confirm yourself'}</p></div><button disabled={!f.value} onClick={()=>copy(f.value)}>Copy</button></div>)}
 <h2>Browser autofill</h2><p>Install the optional extension from the repository's extension folder. Open and verify the employer application page first. The packet is private: it contains only approved basic contact/profile fields and an optional reviewed letter. The V16 extension may attach a separately selected approved resume and click Submit once on supported native Greenhouse or Lever forms after explicit review. Sensitive questions, consent, declarations, unsupported forms and CAPTCHA remain manual.</p>
 <label>Exact employer form URL<input type="url" value={target||job.url} onChange={e=>setTarget(e.target.value)}/></label>
 <label className="prep-check"><input type="checkbox" checked={includeLetter} onChange={e=>setIncludeLetter(e.target.checked)}/>Include the reviewed cover letter (optional)</label>
 <button disabled={!!records[String(job.id)]} onClick={async()=>{setError('');try{if(records[String(job.id)])throw new Error('A submission is already recorded for this job.');const packet=autofillPacket(job,profile,target||job.url,prep.letter||job.draft,includeLetter);await navigator.clipboard.writeText(packet);setNotice('Private packet copied. Paste only into the HireAgent extension on the approved employer page.');}catch(e){setError(e.message);}}}>Copy private autofill packet</button><p className="muted">In Firefox or Chrome, open the verified form and use Paste packet in the updated extension, or press Command + V. You still approve every field before filling. Review the employer page, use Check completed form, then approve Submit once if supported. A click is not proof of success.</p>
 {records[String(job.id)]&&<p>A submission is already recorded. Check your application history before proceeding.</p>}
 <h2>Prepared cover letter and screening answers</h2>
 {(prep.letter||job.draft)?<div className="copy-field"><p className="answer-preview">{prep.letter||job.draft}</p><button onClick={()=>copy(prep.letter||job.draft)}>Copy letter</button></div>:<p>Prepare and save a cover letter in the Prepare tab first.</p>}
 {(prep.questions||[]).map((q,i)=>prep.answers?.[i]&&<div className="copy-field" key={i}><div><strong>{q}</strong><p className="answer-preview">{prep.answers[i]}</p></div><button onClick={()=>copy(prep.answers[i])}>Copy answer</button></div>)}
 <p className="muted">Review drafts and replace all confirmation placeholders before using them.</p>
 <h2>Final review and submission record</h2>
 {FINAL_CHECKS.map((c,i)=><label key={c} className="prep-check"><input type="checkbox" disabled={busy} checked={!!checks[i]} onChange={e=>{const next=[...checks];next[i]=e.target.checked;setChecks(next);}}/>{c}</label>)}
 <label>Actual submission date<input type="date" max={today()} disabled={busy} value={date} onChange={e=>setDate(e.target.value)}/></label>
 <label>Submission method<select disabled={busy} value={method} onChange={e=>setMethod(e.target.value)}>{['Employer website','LinkedIn','Naukri','Indeed','Recruiter email','Other'].map(v=><option key={v}>{v}</option>)}</select></label>
 <label>Confirmation reference or notes (optional)<textarea maxLength={1000} rows="2" disabled={busy} value={notes} onChange={e=>setNotes(e.target.value)}/></label>
 <label className="prep-check"><input type="checkbox" disabled={busy} checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/>I have verified successful submission on the employer website or through a confirmation email.</label>
 <button className="primary" disabled={!online||busy||!confirmed||!FINAL_CHECKS.every((_,i)=>checks[i])||!date} onClick={recordSubmission}>{busy?'Saving…':'Record confirmed application'}</button>
 </>}
 </section>
 <section className="panel form bulk-import"><h2>Application history</h2><p>Current job status from your database; dates and notes recorded here are stored in this browser. Older applications without a record have an unknown submission date.</p>
 {historyRows(jobs,records).length===0&&<p>No submitted or closed applications recorded.</p>}
 {historyRows(jobs,records).map(j=><div className="mail-row" key={j.id}><strong>{j.title}</strong><p>{j.company} · {LABELS[j.status]}</p><p>{j.submission?j.submission.date+' · '+j.submission.method:'Submission date not recorded'}</p>{j.submission?.notes&&<p>{j.submission.notes}</p>}<button onClick={()=>selectJob(j)}>View application</button></div>)}
 </section></div>;
}
