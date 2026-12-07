import test from 'node:test';import assert from 'node:assert/strict';import {filterJobs,draftLetter,makePrompt,resumeMatch,parseBulk} from './logic.js';
const job={title:'Junior Java Developer',company:'Example',location:'India',status:'REVIEW',description:'Java'};
test('search and status filters',()=>{assert.equal(filterJobs([job],'java','REVIEW').length,1);assert.equal(filterJobs([job],'java','APPLIED').length,0);});
test('draft requires approved facts',()=>assert.throws(()=>draftLetter(job,'')));
test('template includes only supplied facts',()=>{assert.match(draftLetter(job,'Java training'),/Java training/);assert.match(makePrompt(job,'Java training'),/Do not invent/)});

test('resume matching distinguishes Java from JavaScript',()=>{
 const m=resumeMatch({...job,description:'JavaScript React Java'},'JavaScript, React');
 assert.deepEqual(m.matched,['JavaScript','React']);assert.ok(m.missing.includes('Java'));assert.equal(m.score,67);
});
test('empty profile or no named skills is not scored',()=>assert.equal(resumeMatch(job,'').score,null));
test('bulk import validates all rows and HTTPS',()=>{
 const row={title:'Engineer',company:'Example',location:'India',url:'https://example.com/jobs/1'};
 assert.equal(parseBulk(JSON.stringify([row]))[0].description,'');
 assert.throws(()=>parseBulk(JSON.stringify([row,{...row,url:'http://example.com'}])));
 assert.throws(()=>parseBulk('[]'));
});
