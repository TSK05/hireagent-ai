import test from 'node:test';
import assert from 'node:assert/strict';
import {classify,parseMessage,fetchRecruiterMail,validClientId,dueState} from './gmail.js';
test('classifications remain suggestions',()=>{
 assert.equal(classify('Interview invitation'),'Possible interview or assessment');
 assert.equal(classify('Application rejected'),'Possible rejection');
 assert.equal(classify('Offer update'),'Possible update');
});
test('metadata parsing ignores body content',()=>{
 const m=parseMessage({id:'1',internalDate:'1700000000000',payload:{headers:[{name:'subject',value:'Interview'},{name:'From',value:'Recruiter'}],body:{data:'secret'}}});
 assert.equal(m.subject,'Interview');assert.equal(m.from,'Recruiter');assert.ok(m.received);assert.equal(m.body,undefined);
});
test('fetch uses read-only metadata and reports failed rows',async()=>{
 const calls=[];const mock=async (url,opts)=>{calls.push({url,opts});return {ok:true,json:async()=>url.includes('/messages?')?{messages:[{id:'a'}],nextPageToken:'next'}:{id:'a',payload:{headers:[{name:'Subject',value:'Interview'}]}}};};
 const r=await fetchRecruiterMail('test-token',mock);
 assert.equal(r.messages.length,1);assert.equal(r.more,true);assert.equal(r.failed,0);
 assert.equal(new URL(calls[1].url).searchParams.get('format'),'metadata');
 assert.equal(calls[1].opts.headers.Authorization,'Bearer test-token');
 assert.equal(calls[1].opts.method,undefined);
});
test('due dates and OAuth client ID validation',()=>{
 assert.equal(dueState('2026-12-07','2026-12-08'),'Overdue');
 assert.equal(dueState('2026-12-08','2026-12-08'),'Due today');
 assert.equal(dueState('2026-12-09','2026-12-08'),'Upcoming');
 assert.ok(validClientId('123-example.apps.googleusercontent.com'));assert.ok(!validClientId('secret'));
});
