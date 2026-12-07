import test from 'node:test';import assert from 'node:assert/strict';import {filterJobs,draftLetter,makePrompt} from './logic.js';
const job={title:'Junior Java Developer',company:'Example',location:'India',status:'REVIEW',description:'Java'};
test('search and status filters',()=>{assert.equal(filterJobs([job],'java','REVIEW').length,1);assert.equal(filterJobs([job],'java','APPLIED').length,0);});
test('draft requires approved facts',()=>assert.throws(()=>draftLetter(job,'')));
test('template includes only supplied facts',()=>{assert.match(draftLetter(job,'Java training'),/Java training/);assert.match(makePrompt(job,'Java training'),/Do not invent/)});
