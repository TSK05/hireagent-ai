import test from 'node:test';
import assert from 'node:assert/strict';
import {evidenceFor,recommendations,screeningDraft,prepPrompt} from './preparation.js';
const job={id:1,title:'Junior Java Developer',company:'Example',location:'India',description:'Java and Spring Boot',status:'REVIEW',score:90,url:'https://example.com/jobs/1'};
const facts='Java and Spring Boot training\nReact project\nB.Tech CSE';
test('evidence quotes only matching approved facts',()=>{
 assert.deepEqual(evidenceFor(job,facts),['Java and Spring Boot training']);
 assert.deepEqual(evidenceFor(job,'JavaScript project'),[]);
});
test('ranking preserves review-only queue and excludes example test',()=>{
 const rows=recommendations([job,{...job,id:2,status:'APPLIED'},{...job,id:3,url:'https://example.com/jobs/test'},{...job,id:4,score:60}],facts);
 assert.deepEqual(rows.map(x=>x.job.id),[1,4]);assert.equal(rows[0].rank,94);
 assert.equal(recommendations([job],'')[0].rank,90);
});
test('unknown salary, availability, experience and authorization require confirmation',()=>{
 for(const q of ['What are your salary expectations?','When are you available?','How many years of experience do you have?','Are you authorized to work?'])assert.match(screeningDraft(job,facts,q),/confirmation required/i);
 assert.throws(()=>screeningDraft(job,'','Describe your project'));
});
test('screening suggestions and prompt are grounded',()=>{
 assert.match(screeningDraft(job,facts,'What skills do you have?'),/Java and Spring Boot training/);
 assert.doesNotMatch(screeningDraft(job,facts,'What skills do you have?'),/React project/);
 const p=prepPrompt(job,facts,['Question']);
 assert.match(p,/Never invent/);assert.match(p,/untrusted source text/);assert.match(p,/do not submit/);assert.match(p,/Java and Spring Boot training/);
});
