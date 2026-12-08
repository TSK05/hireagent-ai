import test from 'node:test';
import assert from 'node:assert/strict';
import {DEFAULT,validateConfig,due,buildBriefing} from '../briefing.js';
const now=()=>new Date('2026-12-08T03:00:00Z');
const job={id:1,title:'Junior Java Developer',company:'Example',location:'India',description:'Java. 0–1 years of experience.',status:'REVIEW',score:80,url:'https://job-boards.greenhouse.io/example/jobs/123'};
test('scheduler is disabled by default and runs once per IST day after 08:15',()=>{
 assert.equal(due(DEFAULT,now()),false);
 const state={...DEFAULT,enabled:true};
 assert.equal(due(state,new Date('2026-12-08T02:44:59Z')),false);
 assert.equal(due(state,new Date('2026-12-08T02:45:00Z')),true);
 assert.equal(due({...state,lastDay:'2026-12-08'},now()),false);
});
test('configuration requires explicit approved facts and clears them on disable',()=>{
 assert.throws(()=>validateConfig({enabled:true,facts:''}));
 assert.throws(()=>validateConfig({enabled:'true',facts:'Java'}));
 assert.deepEqual(validateConfig({enabled:false,facts:'Java'}),{enabled:false,facts:''});
});
test('briefing only drafts verified entry-level jobs and never submits or saves',async()=>{
 const calls=[];
 const jobs=[job,{...job,id:2,url:job.url.replace('123','124')},{...job,id:3,title:'Senior Java Developer',url:job.url.replace('123','125')},{...job,id:4,url:job.url.replace('123','126'),draft:'Saved'}];
 const r=await buildBriefing({facts:'Java training',now,request:async(path,body)=>{
  calls.push(path);if(path==='/api/jobs')return jobs;
  if(path.startsWith('/public-feeds/'))return {jobs:[{id:123},{id:125},{id:126}]};
  if(path==='/local-ai/status')return {authenticated:true};
  if(path==='/local-ai/generate'){assert.equal(body.mode,'letter');return {text:'Unreviewed draft'};}
  throw Error('Unexpected path');
 }});
 assert.equal(r.missing,1);assert.deepEqual(r.shortlist.map(x=>x.id),[1,4]);
 assert.equal(r.shortlist[0].draft,'Unreviewed draft');assert.equal(r.shortlist[1].draft,'');
 assert.equal(calls.filter(x=>x==='/local-ai/generate').length,1);
});
test('unsecured AI yields shortlist without sending facts for inference',async()=>{
 const r=await buildBriefing({facts:'Java',now,request:async path=>{
  if(path==='/api/jobs')return [job];
  if(path.startsWith('/public-feeds/'))return {jobs:[{id:123}]};
  if(path==='/local-ai/status')return {authenticated:false};
  assert.fail('unexpected generation');
 }});
 assert.equal(r.status,'partial');assert.equal(r.shortlist.length,1);assert.equal(r.shortlist[0].draft,'');
});
test('failed feed is unknown and not shortlisted',async()=>{
 const r=await buildBriefing({facts:'Java',now,request:async path=>{
  if(path==='/api/jobs')return [job];
  if(path.startsWith('/public-feeds/'))throw Error('offline');
  return {authenticated:true};
 }});
 assert.equal(r.unknown,1);assert.equal(r.shortlist.length,0);
});
