import {STATUSES,LABELS} from './logic.js';
import {dayKey} from './daily.js';
export const THEME_KEY='hireagent.theme.v1';
export const NAV_GROUPS=[
 {label:'Workspace',items:[['Overview','◫'],['Daily','◷'],['Briefing','☀'],['Discover','◎'],['Jobs','⌕']]},
 {label:'Applications',items:[['Prepare','✓'],['AI Studio','✦'],['Apply','↗'],['Add job','＋'],['Recruiters','✉'],['Interview','◈']]},
 {label:'Preferences',items:[['System','◉'],['Settings','⚙']]}
];
export function safeTheme(value){return ['light','dark','system'].includes(value)?value:'system';}
export function applicationMetrics(jobs,records,reminders,practice,now=new Date()){
 const statuses=STATUSES.map(status=>({status,label:LABELS[status],count:jobs.filter(j=>j.status===status).length}));
 const dates=Array.from({length:7},(_,i)=>dayKey(new Date(now.getTime()-(6-i)*86400000)));
 const unique=new Map();
 for(const r of Object.values(records||{})){if(r&&r.jobId!=null&&typeof r.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(r.date)&&r.date<=dates[6]){const key=String(r.jobId);const old=unique.get(key);if(!old||old.date<r.date)unique.set(key,r);}}
 const activity=dates.map(date=>({date,count:[...unique.values()].filter(r=>r.date===date).length}));
 const pending=(Array.isArray(reminders)?reminders:[]).filter(r=>r&&!r.done&&typeof r.date==='string'&&r.date);
 return {total:jobs.length,statuses,drafts:jobs.filter(j=>['REVIEW','READY'].includes(j.status)&&String(j.draft||'').trim()).length,review:jobs.filter(j=>['REVIEW','READY'].includes(j.status)).length,confirmedToday:activity[6].count,confirmedWeek:activity.reduce((s,x)=>s+x.count,0),activity,overdue:pending.filter(r=>r.date<dates[6]).length,due:pending.filter(r=>r.date===dates[6]).length,upcoming:pending.filter(r=>r.date>dates[6]).length,practiceAttempts:Array.isArray(practice)?practice.filter(r=>r&&typeof r.id==='string'&&['retry','partial','confident'].includes(r.rating)).length:0};
}
