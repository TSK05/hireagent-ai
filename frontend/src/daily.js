import {resumeMatch} from './logic.js';
export const FRESH_KEY='hireagent.freshness.v1', GOAL_KEY='hireagent.daily.goal.v1';
export function readLocal(key,fallback){try{return JSON.parse(localStorage.getItem(key)||'null')??fallback;}catch{return fallback;}}
export function dayIST(date=new Date()){return new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(date).filter(x=>x.type!=='literal').reduce((o,x)=>({...o,[x.type]:x.value}),{});}
export function dayKey(date=new Date()){const d=dayIST(date);return d.year+'-'+d.month+'-'+d.day;}
export function providerRef(url){
 try{const u=new URL(url);if(u.protocol!=='https:'||u.username||u.password||u.port)return null;
 const p=u.pathname.split('/').filter(Boolean);
 if(['boards.greenhouse.io','job-boards.greenhouse.io'].includes(u.hostname)&&p.length===3&&p[1]==='jobs'&&/^[0-9]+$/.test(p[2])&&/^[\w-]{1,100}$/.test(p[0]))return {provider:'greenhouse',board:p[0],id:p[2]};
 if(['jobs.lever.co','jobs.eu.lever.co'].includes(u.hostname)&&[2,3].includes(p.length)&&/^[\w-]{1,100}$/.test(p[0])&&/^[a-f0-9-]{36}$/i.test(p[1])&&(p.length===2||p[2]==='apply'))return {provider:u.hostname==='jobs.lever.co'?'lever':'lever-eu',board:p[0],id:p[1]};
 if(u.hostname==='jobs.ashbyhq.com'&&[2,3].includes(p.length)&&/^[\w-]{1,100}$/.test(p[0])&&/^[a-f0-9-]{36}$/i.test(p[1])&&(p.length===2||p[2]==='application'))return {provider:'ashby',board:p[0],id:p[1]};
 }catch{}return null;
}
export function feedIds(provider,data){
 if(provider==='ashby'){
  if(!Array.isArray(data?.jobs))throw Error('Unexpected Ashby response');
  const listed=data.jobs.filter(x=>x?.isListed===true);
  const refs=listed.map(x=>providerRef(x.jobUrl));
  if(refs.some(x=>x?.provider!=='ashby'))throw Error('Unexpected Ashby listing URL');
  return new Set(refs.map(x=>x.id));
 }
 const rows=provider==='greenhouse'?data?.jobs:data;
 if(!Array.isArray(rows)||rows.some(x=>!x||!['number','string'].includes(typeof x.id)))throw new Error('Unexpected provider response');
 if(provider==='greenhouse'&&Number.isFinite(data?.meta?.total)&&data.meta.total>rows.length)throw new Error('Incomplete provider response');
 return new Set(rows.map(x=>String(x.id)));
}
export function checkGroups(jobs,cache={},force=false,now=Date.now()){
 const groups=new Map();
 for(const job of jobs){
  if(!['REVIEW','READY'].includes(job.status))continue;
  const ref=providerRef(job.url);if(!ref)continue;
  const entry=cache[String(job.id)];if(!force&&entry?.url===job.url&&now-entry.checkedAt<6*3600000)continue;
  const key=ref.provider+'/'+ref.board;
  if(!groups.has(key))groups.set(key,[]);
  groups.get(key).push({job,ref});
 }
 return Array.from(groups.entries()).slice(0,10);
}
export async function fetchFeed(key,fetcher=fetch){const res=await fetcher('/public-feeds/'+key,{headers:{'X-HireAgent-Local':'1'},cache:'no-store'});if(!res.ok)throw new Error('Provider unavailable');return res.json();}
export function entryFit(job){
 const title=String(job.title||'').toLowerCase(),desc=String(job.description||'').replace(/<[^>]*>/g,' ').toLowerCase();
 const relevant=/\b(java|software|frontend|front.end|full.stack|backend|back.end|web developer|ui|ux|product design(?:er)?|interaction design(?:er)?|user experience|user interface|application developer|sde)\b/.test(title);
 const senior=/\b(senior|sr|staff|principal|lead|manager|architect|director|head|sde\s*[234]|engineer\s*(?:ii|iii|iv|[234])|e[3456])\b/.test(title);
 const experience=Array.from(desc.matchAll(/\b(\d{1,2})\s*(?:[-–]\s*(\d{1,2})|\s+to\s+(\d{1,2})|\+)?\s*(?:years?|yrs?)\s*(?:of\s+)?(?:relevant\s+|professional\s+|work\s+)?experience\b/g));
 const more=experience.some(m=>Number(m[1])>=2);
 const entryYears=experience.some(m=>Number(m[1])<=1);
 const early=/\b(intern(?:ship)?|junior|graduate|fresher|entry.level|early.careers?|trainee|new grad)\b/.test(title)||entryYears;
 if(!relevant||senior||more)return {kind:'low',reason:!relevant?'Outside target roles':senior?'Senior-level title':'Possible 2+ years requirement'};
 return early?{kind:'entry',reason:'Entry-level signal; verify eligibility'}:{kind:'unknown',reason:'Experience requirement unclear'};
}
export function dailyStats(jobs,records,key){
 const today=Object.values(records||{}).filter(x=>x?.date===key&&x?.jobId!=null);
 return {submitted:new Set(today.map(x=>String(x.jobId))).size,review:jobs.filter(j=>j.status==='REVIEW').length,ready:jobs.filter(j=>j.status==='READY').length,interview:jobs.filter(j=>j.status==='INTERVIEW').length};
}
export function leverRows(data,board,company,region='lever'){
 if(!Array.isArray(data))throw new Error('Unexpected Lever response');
 return data.flatMap(x=>{
  const url=x?.hostedUrl,ref=providerRef(url);
  if(!ref||ref.provider!==region||ref.board!==board||ref.id!==String(x.id)||!x.text||!x.categories?.location)return [];
  const job={title:String(x.text).slice(0,200),company:company.slice(0,150),location:String(x.categories.location).slice(0,200),url,description:[x.descriptionPlain,...(Array.isArray(x.lists)?x.lists.map(l=>String(l.text||'')+'\n'+String(l.content||'').replace(/<[^>]*>/g,' ')):[]),x.additionalPlain].filter(Boolean).join('\n').slice(0,30000)};
  const fit=entryFit(job);
  if(fit.kind==='low'||!/\b(india|hyderabad|bengaluru|bangalore|chennai|pune|mumbai|delhi|gurugram|gurgaon|noida|kolkata|ahmedabad|kochi|global remote|remote worldwide)\b/i.test(job.location))return [];
  return [{job,fit}];
 }).sort((a,b)=>Number(b.fit.kind==='entry')-Number(a.fit.kind==='entry')).slice(0,30);
}
export function prioritized(jobs,profile,cache){
 return jobs.filter(j=>['REVIEW','READY'].includes(j.status)&&j.url!=='https://example.com/jobs/test').map(job=>({job,fit:entryFit(job),fresh:cache[String(job.id)]?.url===job.url?cache[String(job.id)]:null,match:resumeMatch(job,profile).score})).sort((a,b)=>{
 const rank=x=>(x.fresh?.state==='missing'?-1000:0)+({entry:100,unknown:0,low:-100}[x.fit.kind])+(x.match??0)/2+Math.max(0,Math.min(100,Number(x.job.score)||0))/4;
 return rank(b)-rank(a);
 });
}
