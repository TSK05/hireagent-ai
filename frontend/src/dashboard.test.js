import test from 'node:test';
import assert from 'node:assert/strict';
import {applicationMetrics,NAV_GROUPS,safeTheme} from './dashboard.js';
test('navigation keeps each existing workspace accessible exactly once',()=>{
 const pages=NAV_GROUPS.flatMap(g=>g.items.map(([p])=>p));
 assert.equal(pages.length,13);assert.equal(new Set(pages).size,13);
 for(const page of ['Overview','Daily','Briefing','Discover','Jobs','Prepare','AI Studio','Apply','Add job','Recruiters','Interview','System','Settings'])assert.ok(pages.includes(page));
});
test('theme settings allow only supported modes',()=>{
 for(const theme of ['system','light','dark'])assert.equal(safeTheme(theme),theme);
 assert.equal(safeTheme(null),'system');assert.equal(safeTheme('unknown'),'system');
});
test('dashboard separates actual submission records from current job status',()=>{
 const jobs=[{id:1,status:'APPLIED'},{id:2,status:'INTERVIEW'},{id:3,status:'READY',draft:'review me'},{id:4,status:'REVIEW'}];
 const records={a:{jobId:1,date:'2026-12-08'},b:{jobId:1,date:'2026-12-08'},c:{jobId:2,date:'2026-12-04'},d:{jobId:7,date:'2026-12-09'}};
 const m=applicationMetrics(jobs,records,[{date:'2026-12-07',done:false},{date:'2026-12-08',done:false},{date:'2026-12-08',done:true}],[{id:'j1',rating:'partial'}],new Date('2026-12-07T20:00:00Z'));
 assert.equal(m.total,4);assert.equal(m.review,2);assert.equal(m.drafts,1);assert.equal(m.confirmedToday,1);assert.equal(m.confirmedWeek,2);
 assert.equal(m.overdue,1);assert.equal(m.due,1);assert.equal(m.practiceAttempts,1);
 assert.equal(m.activity[6].date,'2026-12-08');assert.equal(m.statuses.reduce((s,x)=>s+x.count,0),4);
});
test('no submissions inferred from applied status alone',()=>{
 const m=applicationMetrics([{status:'APPLIED'}],{},[],[],new Date('2026-12-08T10:00:00Z'));
 assert.equal(m.confirmedWeek,0);assert.equal(m.activity.length,7);
});
