import {resumeMatch} from './logic.js';
import {entryFit} from './daily.js';
import {evidenceFor} from './preparation.js';
export const MODES={letter:'Cover letter',answer:'Screening answer',analysis:'Job requirements',resume:'Resume improvements'};
export function manualQuestion(q){
 return /\b(salary|compensation|pay|ctc|notice|availability|available|start date|relocat|visa|sponsor|authoriz|authoris|citizen|work permit|years?|experience duration|cgpa|gpa|grade|disability|gender|race|ethnicity|religion|veteran|passport|criminal|age|birth|nationality)\w*/i.test(q);
}
export function aiInput(job,profile,mode,question=''){
 if(!Object.hasOwn(MODES,mode))throw new Error('Unknown task.');
 if(!job||!job.title||!job.company)throw new Error('Choose a job.');
 if(typeof profile!=='string'||!profile.trim())throw new Error('Save approved resume facts in Settings.');
 if(mode==='answer'&&(!question.trim()||manualQuestion(question)))throw new Error('This question needs your own confirmed answer, or a non-sensitive question.');
 return {mode,question:question.trim().slice(0,500),facts:profile.trim().slice(0,7000),job:{title:String(job.title).slice(0,200),company:String(job.company).slice(0,150),location:String(job.location||'').slice(0,200),description:String(job.description||'').replace(/<[^>]*>/g,' ').slice(0,6000)}};
}
export function jobEvidence(job,profile){
 const m=resumeMatch(job,profile);
 return {fit:entryFit(job),matched:m.matched,missing:m.missing,score:m.score,evidence:evidenceFor(job,profile)};
}
export async function localRequest(path,body,fetcher=fetch){
 const r=await fetcher('/local-ai/'+path,{method:body?'POST':'GET',headers:{'X-HireAgent-Local':'1','Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});
 let data;try{data=await r.json();}catch{throw new Error('Local AI endpoint unavailable. Restart Vite after updating.');}
 if(!r.ok)throw new Error(data.message||'Local model unavailable.');
 return data;
}
