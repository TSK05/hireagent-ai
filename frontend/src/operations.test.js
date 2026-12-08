import test from 'node:test';
import assert from 'node:assert/strict';
import {authHeaders,verifiedModel,MODEL_BASE} from '../localAiServer.js';
import {batchCandidates,draftBatch,browserBackup} from './operations.js';
const key='a'.repeat(64);
const job={id:1,title:'Junior Java Developer',company:'Example',location:'India',description:'Java',url:'https://job-boards.greenhouse.io/example/jobs/1',status:'REVIEW',score:80};
test('authentication key must be 256-bit hex',()=>{
 assert.equal(authHeaders(key).Authorization,'Bearer '+key);
 assert.throws(()=>authHeaders(''));
 assert.throws(()=>authHeaders('a\nb'));
});
test('reject model endpoints that accept unauthenticated completions',async()=>{
 await assert.rejects(()=>verifiedModel(key,async()=>({status:400})),/did not reject/);
});
test('verify rejection and use bearer key on fixed model endpoint',async()=>{
 let count=0;
 const result=await verifiedModel(key,async(url,options)=>{
  count++;if(count===1){assert.equal(url,MODEL_BASE+'/chat/completions');assert.equal(options.headers.Authorization,undefined);return {status:401};}
  assert.equal(url,MODEL_BASE+'/models');assert.equal(options.headers.Authorization,'Bearer '+key);return {ok:true,json:async()=>({data:[{id:'model'}]})};
 });
 assert.equal(result.model,'model');
});
test('batch skips missing, stale, saved and mismatched jobs',()=>{
 const now=100000000, jobs=[job,{...job,id:2,draft:'Saved'},{...job,id:3},{...job,id:4,title:'Senior Engineer'},{...job,id:5}];
 const cache=Object.fromEntries(jobs.map(j=>[j.id,{url:j.url,checkedAt:now-1000,state:'listed'}]));
 cache[3].state='missing';cache[5].checkedAt=0;
 assert.deepEqual(batchCandidates(jobs,'Java',cache,now).map(x=>x.job.id),[1]);
});
test('batch generates sequential results without saving or submitting',async()=>{
 const results=[];let called=0;
 await draftBatch([{job},{job:{...job,id:2}}],'Java',r=>results.push(r),()=>false,async(path,body)=>{called++;assert.equal(path,'generate');assert.equal(body.mode,'letter');return {text:'Draft'};});
 assert.equal(called,2);assert.equal(results.length,2);
});
test('backup omits unrelated browser storage',()=>{
 const data={'hireagent.facts':'facts','hireagent.applicant.v1':'{}','unrelated':'private','hireagent.gmail.token':'secret'};
 const backup=browserBackup({getItem:k=>data[k]??null});
 assert.deepEqual(Object.keys(backup.entries),['hireagent.facts','hireagent.applicant.v1']);
});
