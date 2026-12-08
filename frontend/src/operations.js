import {prioritized} from './daily.js';
import {aiInput,localRequest} from './localAi.js';
export function batchCandidates(jobs,profile,cache,now=Date.now()){
 return prioritized(jobs,profile,cache).filter(x=>x.fit.kind!=='low'&&x.fresh?.state==='listed'&&now-x.fresh.checkedAt>=0&&now-x.fresh.checkedAt<6*3600000&&!x.job.draft?.trim()).slice(0,3);
}
export async function draftBatch(items,profile,onResult,shouldStop=()=>false,request=localRequest){
 for(const item of items.slice(0,3)){
  if(shouldStop())break;
  try{const r=await request('generate',aiInput(item.job,profile,'letter'));if(shouldStop())break;onResult({job:item.job,text:r.text,truncated:r.truncated,error:''});}
  catch(e){if(shouldStop())break;onResult({job:item.job,text:'',error:e.message});break;}
 }
}
export const BACKUP_KEYS=['hireagent.facts','hireagent.applicant.v1','hireagent.preparation.v1','hireagent.submissions.v1','hireagent.daily.goal.v1','hireagent.freshness.v1','hireagent.discovery.sources.v1','hireagent.reminders.v1','hireagent.interview.progress.v1','hireagent.theme.v1'];
export function browserBackup(storage){return {version:1,createdAt:new Date().toISOString(),entries:Object.fromEntries(BACKUP_KEYS.flatMap(key=>{const value=storage.getItem(key);return value===null?[]:[[key,value]];}))};}
