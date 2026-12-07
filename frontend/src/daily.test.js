import test from 'node:test';
import assert from 'node:assert/strict';
import {feedTarget} from '../publicFeeds.js';
import {providerRef,feedIds,checkGroups,entryFit,dailyStats,dayKey,leverRows,prioritized} from './daily.js';
const job={id:1,title:'Junior Java Developer',company:'Example',location:'India',description:'0–2 years of experience Java',status:'REVIEW',score:80,url:'https://job-boards.greenhouse.io/example/jobs/123'};
test('strict provider URL and fixed-host feed proxy',()=>{
 assert.deepEqual(providerRef(job.url),{provider:'greenhouse',board:'example',id:'123'});
 assert.equal(providerRef('https://job-boards.greenhouse.io.evil.com/example/jobs/123'),null);
 assert.equal(feedTarget('/public-feeds/greenhouse/example'),'https://boards-api.greenhouse.io/v1/boards/example/jobs');
 for(const p of ['/public-feeds/greenhouse/../evil','/public-feeds/lever/x?url=https://evil.com','/public-feeds/other/example'])assert.equal(feedTarget(p),null);
});
test('freshness cache and incomplete responses',()=>{
 const cache={'1':{url:job.url,checkedAt:1000,state:'listed'}};
 assert.equal(checkGroups([job],cache,false,2000).length,0);
 assert.equal(checkGroups([job],cache,true,2000).length,1);
 assert.equal(checkGroups([{...job,status:'APPLIED'}],{},true).length,0);
 assert.throws(()=>feedIds('greenhouse',{jobs:[],meta:{total:1}}));
 assert.deepEqual([...feedIds('greenhouse',{jobs:[{id:123}]})],['123']);
});
test('entry-level ranges and senior signals',()=>{
 assert.equal(entryFit(job).kind,'entry');
 assert.equal(entryFit({...job,description:'3+ years of experience'}).kind,'low');
 assert.equal(entryFit({...job,title:'Software Engineer E3'}).kind,'low');
 assert.equal(entryFit({...job,title:'Software Engineer',description:''}).kind,'unknown');
});
test('counts only explicit submission dates in India time',()=>{
 assert.equal(dayKey(new Date('2026-12-07T19:00:00Z')),'2026-12-08');
 assert.equal(dailyStats([{...job,status:'APPLIED'}],{},'2026-12-08').submitted,0);
 assert.equal(dailyStats([job],{'1':{jobId:1,date:'2026-12-08'}},'2026-12-08').submitted,1);
});
test('Lever imports require a matching provider identity and relevant location',()=>{
 const id='12345678-1234-1234-1234-123456789abc';
 const row={id,text:'Junior Software Engineer',hostedUrl:'https://jobs.lever.co/example/'+id,categories:{location:'Hyderabad, India'},descriptionPlain:'Java'};
 assert.equal(leverRows([row],'example','Example').length,1);
 assert.equal(leverRows([{...row,categories:{location:'USA'}}],'example','Example').length,0);
 assert.equal(leverRows([row],'wrong','Example').length,0);
});
test('missing listing is deprioritized without deleting it',()=>{
 const other={...job,id:2};
 assert.deepEqual(prioritized([job,other],'Java',{'1':{url:job.url,state:'missing'}}).map(r=>r.job.id),[2,1]);
});
