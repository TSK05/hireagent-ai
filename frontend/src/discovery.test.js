import test from 'node:test';
import assert from 'node:assert/strict';
import {feedTarget} from '../publicFeeds.js';
import {providerRef,feedIds} from './daily.js';
import {sourceConfig,roleTrack,countryTags,sponsorship,identity,normalizeBoard,shortlist,scanSources} from './discovery.js';
const uuid='12345678-1234-1234-1234-123456789abc';
const source=sourceConfig('ashby','example','Example');
const ashby={jobUrl:'https://jobs.ashbyhq.com/example/'+uuid,title:'Junior Product Designer',location:'London, UK',descriptionPlain:'We offer visa sponsorship. Figma experience.',isListed:true};
test('fixed host provider routes and listed Ashby jobs',()=>{
 assert.equal(feedTarget('/public-feeds/ashby/example'),'https://api.ashbyhq.com/posting-api/job-board/example');
 assert.equal(feedTarget('/public-feeds/greenhouse-full/example'),'https://boards-api.greenhouse.io/v1/boards/example/jobs?content=true');
 assert.equal(feedTarget('/public-feeds/ashby/example?url=evil'),null);
 assert.equal(providerRef(ashby.jobUrl).id,uuid);
 assert.deepEqual([...feedIds('ashby',{jobs:[ashby,{...ashby,isListed:false}]})],[uuid]);
 assert.equal(normalizeBoard({jobs:[ashby,{...ashby,isListed:false}]},source).length,1);
 assert.equal(normalizeBoard({jobs:[ashby]},sourceConfig('ashby','other','Other')).length,0);
});
test('role and location preferences remain conservative',()=>{
 assert.equal(roleTrack('Junior Product Designer'),'design');
 assert.equal(roleTrack('Frontend Developer'),'software');
 assert.deepEqual(countryTags('Remote'),[]);
 assert.deepEqual(countryTags('Hyderabad, India'),['India']);
 assert.deepEqual(countryTags('London, UK'),['United Kingdom']);
});
test('sponsorship distinguishes wording from absence and restrictions',()=>{
 assert.equal(sponsorship('We offer visa sponsorship.').state,'positive');
 assert.equal(sponsorship('We cannot provide visa sponsorship.').state,'restricted');
 assert.equal(sponsorship('Do you require visa sponsorship?').state,'unclear');
 assert.equal(sponsorship('We may provide visa sponsorship.').state,'unclear');
 assert.equal(sponsorship('Great benefits.').state,'not-stated');
});
test('canonical provider identity prevents duplicate links',()=>{
 assert.equal(identity('https://boards.greenhouse.io/example/jobs/123?utm_source=x'),identity('https://job-boards.greenhouse.io/example/jobs/123'));
 assert.equal(identity(ashby.jobUrl),identity(ashby.jobUrl+'/application'));
});
test('filter design track, sponsorship and duplicates',()=>{
 const jobs=normalizeBoard({jobs:[ashby]},source);
 const opts={track:'design',countries:['United Kingdom'],includeUnknown:false,sponsorOnly:true};
 assert.equal(shortlist(jobs,[],'Figma',opts).length,1);
 assert.equal(shortlist(jobs,jobs,'Figma',opts).length,0);
 assert.equal(shortlist(jobs,[],'Figma',{...opts,track:'software'}).length,0);
 assert.equal(shortlist([{...jobs[0],description:'No sponsorship available.'}],[],'Figma',opts).length,0);
});
test('scan reports failures without inventing jobs',async()=>{
 const r=await scanSources([source,sourceConfig('lever','other','Other')],async path=>{if(path==='ashby/example')return {jobs:[ashby]};throw Error('offline');});
 assert.equal(r.read,1);assert.equal(r.rows.length,1);assert.equal(r.warnings.length,1);
});
