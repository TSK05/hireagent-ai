import test from 'node:test';
import assert from 'node:assert/strict';
import {cleanProfile,applicationFields,reviewableJobs,submissionRecord,historyRows} from './assisted.js';
const job={id:1,title:'Junior Java Developer',company:'Example',status:'REVIEW',url:'https://example.com/jobs/1'};
test('profile uses explicit values and only safe HTTPS links',()=>{
 const p=cleanProfile({fullName:' Test User ',portfolio:'https://example.com',unknown:'secret'});
 assert.equal(p.fullName,'Test User');assert.equal(p.unknown,undefined);
 assert.equal(applicationFields(p).find(f=>f.key==='workAuthorization').value,'');
 for(const url of ['javascript:alert(1)','http://example.com','https://user:password@example.com'])assert.throws(()=>cleanProfile({portfolio:url}));
});
test('assistant excludes test and already submitted jobs',()=>{
 assert.deepEqual(reviewableJobs([job,{...job,id:2,url:'https://example.com/jobs/test'},{...job,id:3,status:'APPLIED'}]),[job]);
});
test('submission records only valid dates and reviewable jobs',()=>{
 assert.equal(submissionRecord(job,'2026-12-08','Employer website','Confirmed').date,'2026-12-08');
 assert.throws(()=>submissionRecord(job,'2026-02-30','Other',''));
 assert.throws(()=>submissionRecord({...job,status:'APPLIED'},'2026-12-08','Other',''));
});
test('history retains unknown dates for older applied jobs',()=>{
 const a={...job,status:'APPLIED'}, b={...job,id:2,status:'INTERVIEW'};
 const rows=historyRows([a,b,{...job,id:3}],{'1':submissionRecord(job,'2026-12-08','Employer website','')});
 assert.equal(rows.length,2);assert.equal(rows[0].submission.date,'2026-12-08');assert.equal(rows[1].submission,null);
});
