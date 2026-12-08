import {dayKey,checkGroups,feedIds,prioritized} from './src/daily.js';
import {aiInput} from './src/localAi.js';
export const DEFAULT={enabled:false,facts:'',lastDay:'',report:null};
export function validateConfig(body){
 if(!body||typeof body.enabled!=='boolean')throw Error('Choose enabled or disabled.');
 if(!body.enabled)return {enabled:false,facts:''};
 if(typeof body.facts!=='string'||!body.facts.trim()||body.facts.length>7000)throw Error('Save a valid approved resume facts snapshot first.');
 return {enabled:true,facts:body.facts.trim()};
}
export function due(state,now=new Date()){
 const time=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(now);
 return state.enabled&&state.lastDay!==dayKey(now)&&time>='08:15';
}
export async function buildBriefing({facts,request,stopped=()=>false,now=()=>new Date()}){
 const report={day:dayKey(now()),startedAt:now().toISOString(),status:'running',scanned:0,missing:0,unknown:0,shortlist:[],warnings:[]};
 const jobs=await request('/api/jobs');
 if(!Array.isArray(jobs))throw Error('Job database response invalid.');
 const groups=checkGroups(jobs,{},true);
 const cache={};
 for(const [key,items] of groups){
  if(stopped())break;
  let ids=null;try{ids=feedIds(items[0].ref.provider,await request('/public-feeds/'+key));}catch{report.warnings.push('Could not verify board '+key);}
  for(const {job,ref} of items){const state=!ids?'unknown':ids.has(ref.id)?'listed':'missing';cache[String(job.id)]={url:job.url,state,checkedAt:now().getTime()};report.scanned++;if(state==='missing')report.missing++;if(state==='unknown')report.unknown++;}
 }
 const candidates=prioritized(jobs,facts,cache).filter(x=>x.fresh?.state==='listed'&&x.fit.kind==='entry').slice(0,10);
 report.shortlist=candidates.map(x=>({id:x.job.id,title:x.job.title,company:x.job.company,location:x.job.location,url:x.job.url,fit:x.fit.reason,match:x.match,checkedAt:x.fresh.checkedAt,draft:'',draftStatus:x.job.draft?.trim()?'Existing saved letter':'Not generated'}));
 if(!stopped()){
  try{
   const health=await request('/local-ai/status');
   if(health.authenticated!==true)throw Error('AI is not secured.');
   for(const row of report.shortlist.filter(x=>x.draftStatus==='Not generated').slice(0,3)){
    if(stopped())break;
    const item=candidates.find(x=>x.job.id===row.id);
    try{const r=await request('/local-ai/generate',aiInput(item.job,facts,'letter'));if(stopped())break;if(typeof r.text!=='string'||!r.text.trim())throw Error('Empty draft');row.draft=r.text.slice(0,10000);row.draftStatus=r.truncated?'Draft truncated — review':'Unreviewed draft';}
    catch{row.draftStatus='Generation failed';report.warnings.push('Local AI generation stopped; remaining jobs can be prepared manually.');break;}
   }
  }catch{report.warnings.push('Authenticated model unavailable; shortlist only.');}
 }
 report.status=stopped()?'stopped':report.warnings.length?'partial':'complete';
 report.finishedAt=now().toISOString();
 return report;
}
