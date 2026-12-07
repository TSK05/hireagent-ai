export const PROFILE_FIELDS=[
 ['fullName','Full name','text'],['givenName','Given / first name','text'],['familyName','Family / last name','text'],['email','Email','email'],['phone','Phone','tel'],['location','Current location','text'],
 ['education','Education','text'],['graduation','Graduation month/year','text'],['linkedin','LinkedIn URL','url'],['github','GitHub URL','url'],['portfolio','Portfolio URL','url'],
 ['availability','Availability / notice period','text'],['salary','Salary expectations (include currency and period)','text'],['workAuthorization','Work authorization (specify country)','text']
];
export const FINAL_CHECKS=['I verified the original listing and eligibility','I reviewed the form answers and cover letter','I selected the correct resume and attachments'];
export const PROFILE_KEY='hireagent.applicant.v1';
export const HISTORY_KEY='hireagent.submissions.v1';
export function cleanProfile(value){
 const out={};
 for(const [key,label,type] of PROFILE_FIELDS){
  const v=String(value?.[key]||'').trim().slice(0,500);
  if(type==='url'&&v){let u;try{u=new URL(v);}catch{throw new Error(label+' must be a valid HTTPS URL.');}if(u.protocol!=='https:'||u.username||u.password)throw new Error(label+' must be a valid HTTPS URL.');}
  out[key]=v;
 }
 return out;
}
export function applicationFields(profile){
 return PROFILE_FIELDS.map(([key,label])=>({key,label,value:String(profile?.[key]||'').trim()}));
}
export function reviewableJobs(jobs){return jobs.filter(j=>['REVIEW','READY'].includes(j.status)&&j.url!=='https://example.com/jobs/test');}
export function submissionRecord(job,date,method,notes){
 if(!job||!reviewableJobs([job]).length)throw new Error('Select a reviewable real job.');
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||Number.isNaN(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date)throw new Error('Enter a valid submission date.');
 return {jobId:job.id,title:job.title,company:job.company,url:job.url,date,method:String(method||'Employer website').slice(0,100),notes:String(notes||'').slice(0,1000)};
}
export function historyRows(jobs,records){
 return jobs.filter(j=>['APPLIED','INTERVIEW','REJECTED'].includes(j.status)||records[String(j.id)]).map(j=>({...j,submission:records[String(j.id)]||null})).sort((a,b)=>(b.submission?.date||'').localeCompare(a.submission?.date||'')||String(b.updatedAt||'').localeCompare(String(a.updatedAt||'')));
}

export function autofillPacket(job,profile,target,letter,includeLetter=false){
 if(!reviewableJobs([job]).length)throw new Error('Choose a reviewable job.');
 const url=new URL(target||job.url);
 if(url.protocol!=='https:'||url.username||url.password)throw new Error('Use the exact HTTPS employer application page.');
 url.hash='';
 const approved=cleanProfile(profile);
 const fields=Object.fromEntries(['fullName','givenName','familyName','email','phone','linkedin','github','portfolio'].filter(k=>approved[k]).map(k=>[k,approved[k]]));
 if(!Object.keys(fields).length&&!(includeLetter&&letter?.trim()))throw new Error('Save applicant details or a reviewed cover letter first.');
 if(includeLetter&&(!letter?.trim()||letter.length>10000||/\[[^\]]+\]/.test(letter)))throw new Error('Review the letter and remove confirmation placeholders first.');
 return JSON.stringify({version:1,job:{title:job.title,company:job.company,url:job.url},target:url.href,fields,letter:includeLetter?letter.trim():''},null,2);
}
