import {providerRef,entryFit,fetchFeed} from './daily.js';
import {resumeMatch} from './logic.js';
export const SOURCE_KEY='hireagent.discovery.sources.v1';
export const COUNTRIES=['India','United Kingdom','United States','Canada','Ireland','Germany','New Zealand','Worldwide remote'];
export const PROVIDERS={'greenhouse':'Greenhouse','lever':'Lever','lever-eu':'Lever EU','ashby':'Ashby'};
export function sourceConfig(provider,board,company){
 if(!Object.hasOwn(PROVIDERS,provider)||!(/^[\w-]{1,100}$/).test(board.trim())||!company.trim())throw Error('Enter a verified public board token and employer name.');
 return {provider,board:board.trim(),company:company.trim().slice(0,150)};
}
function plain(s){return String(s||'').replace(/&lt;/gi,'<').replace(/&gt;/gi,'>').replace(/&amp;/gi,'&').replace(/&nbsp;|&#160;/gi,' ').replace(/<(?:\/?(?:p|div|li|ul|h[1-6])|br)\b[^>]*>/gi,'\n').replace(/<[^>]*>/g,' ').replace(/&quot;/gi,'"').replace(/&#39;/gi,"'").trim();}
export function roleTrack(title){
 const t=String(title).toLowerCase();
 if(/\b(ui|ux|user experience|user interface|product design(?:er)?|interaction design(?:er)?)\b/.test(t)&&!/\b(engineer|developer)\b/.test(t))return 'design';
 if(/\b(software|java|frontend|front.end|backend|back.end|full.stack|web developer|application developer|sde)\b/.test(t))return 'software';
 return 'other';
}
export function countryTags(location){
 const t=String(location||'');
 const patterns={
 'India':/\b(india|hyderabad|bengaluru|bangalore|chennai|pune|mumbai|delhi|gurugram|gurgaon|noida|kolkata|ahmedabad|kochi|chandigarh)\b/i,
 'United Kingdom':/\b(united kingdom|uk|england|scotland|wales|london|manchester|bristol|edinburgh|swindon)\b/i,
 'United States':/\b(united states|usa|u\.s\.a\.?|new york|san francisco|seattle|boston|austin|california|texas|chicago)\b/i,
 'Canada':/\b(canada|toronto|vancouver|ottawa|montreal|calgary|ontario)\b/i,
 'Ireland':/\b(ireland|dublin|cork|galway)\b/i,
 'Germany':/\b(germany|deutschland|berlin|munich|münchen|hamburg|frankfurt)\b/i,
 'New Zealand':/\b(new zealand|auckland|wellington|christchurch)\b/i,
 'Worldwide remote':/\b(worldwide|global remote|remote globally|work from anywhere in the world)\b/i
 };
 return COUNTRIES.filter(c=>patterns[c].test(t));
}
export function sponsorship(description){
 const lines=plain(description).replace(/([.!?])\s+/g,'$1\n').split(/\n+/).map(x=>x.trim()).filter(Boolean);
 const mentions=lines.filter(x=>/\b(visa|immigration|work permit|work authorization|work authorisation|sponsor(?:ship|ed|ing)?)\b/i.test(x));
 const negative=mentions.filter(x=>/\b(?:no|not|cannot|can't|unable to|do not|does not|will not|without|won't)\b.{0,90}\b(?:sponsor|visa|immigration|work permit)|\bsponsor(?:ship|ed|ing)?\b.{0,65}\b(?:not available|not provided|not offered|not supported|unavailable)|\b(?:must|required to)\b.{0,80}\b(?:authorized|authorised|right to work)\b/i.test(x));
 const positive=mentions.filter(x=>/\b(?:we (?:can|will|do|offer|provide|support)|(?:visa|immigration|work permit) sponsorship (?:is )?(?:available|provided|offered|supported)|(?:offer|provide|support) (?:employment |work |visa |immigration )?sponsorship)\b/i.test(x)&&/\bsponsor(?:ship|ed|ing)?\b/i.test(x)&&!/\b(?:not|no|cannot|without|unable|may|might|case.by.case|if eligible|subject to)\b/i.test(x));
 const state=negative.length&&positive.length?'conflicting':negative.length?'restricted':positive.length?'positive':mentions.length?'unclear':'not-stated';
 return {state,evidence:(state==='restricted'?negative:state==='positive'?positive:mentions).slice(0,3).map(x=>x.slice(0,700))};
}
export function identity(url){
 const r=providerRef(url);
 if(r)return [r.provider,r.board.toLowerCase(),r.id.toLowerCase()].join('/');
 try{const u=new URL(url);if(u.protocol!=='https:'||u.username||u.password)return null;u.hash='';for(const k of [...u.searchParams.keys()])if(/^utm_|^(source|ref|gh_src)$/i.test(k))u.searchParams.delete(k);return u.href;}catch{return null;}
}
export function normalizeBoard(data,source){
 const rows=['greenhouse','ashby'].includes(source.provider)?data?.jobs:data;
 if(!Array.isArray(rows))throw Error('Unexpected provider response.');
 if(source.provider==='greenhouse'&&Number.isFinite(data?.meta?.total)&&data.meta.total>rows.length)throw Error('Incomplete board response.');
 return rows.flatMap(x=>{
 if(!x||source.provider==='ashby'&&x.isListed!==true)return [];
 const url=source.provider==='greenhouse'?x.absolute_url:source.provider==='ashby'?x.jobUrl:x.hostedUrl;
 const ref=providerRef(url);
 if(!ref||ref.provider!==source.provider||ref.board.toLowerCase()!==source.board.toLowerCase()||(source.provider!=='ashby'&&ref.id!==String(x.id)))return [];
 const title=x.title||x.text;
 const location=source.provider==='greenhouse'?x.location?.name:source.provider==='ashby'?[x.location,...(Array.isArray(x.secondaryLocations)?x.secondaryLocations.map(l=>l?.location):[])].filter(Boolean).join('; '):x.categories?.location;
 const description=source.provider==='greenhouse'?plain(x.content):source.provider==='ashby'?plain(x.descriptionPlain||x.descriptionHtml):[plain(x.descriptionPlain||x.description),...(Array.isArray(x.lists)?x.lists.map(l=>plain(l.text)+'\n'+plain(l.content)):[]),plain(x.additionalPlain||x.additional)].join('\n');
 if(!title||!location)return [];
 return [{title:String(title).slice(0,200),company:source.company,location:String(location).slice(0,200),url,description:description.slice(0,30000)}];
 });
}
export function shortlist(rows,saved,profile,filters){
 const known=new Set(saved.map(j=>identity(j.url)).filter(Boolean)),seen=new Set();
 return rows.flatMap(job=>{
 const key=identity(job.url);if(!key||known.has(key)||seen.has(key))return [];seen.add(key);
 const track=roleTrack(job.title),fit=entryFit(job),countries=countryTags(job.location),sponsor=sponsorship(job.description),match=resumeMatch(job,profile).score;
 if(track==='other'||fit.kind==='low'||(filters.track!=='all'&&track!==filters.track)||(!filters.includeUnknown&&fit.kind!=='entry')||!countries.some(c=>filters.countries.includes(c)))return [];
 if(filters.sponsorOnly&&!countries.includes('India')&&sponsor.state!=='positive')return [];
 return [{key,job,track,fit,countries,sponsor,match}];
 }).sort((a,b)=>Number(b.countries.includes('India'))-Number(a.countries.includes('India'))||Number(b.fit.kind==='entry')-Number(a.fit.kind==='entry')||(b.match??0)-(a.match??0)).slice(0,100);
}
export async function scanSources(sources,request=fetchFeed,onProgress=()=>{}){
 const rows=[],warnings=[];let read=0,scanned=0;
 for(const source of sources.slice(0,20)){
  try{const s=sourceConfig(source.provider,source.board,source.company);const data=await request((s.provider==='greenhouse'?'greenhouse-full':s.provider)+'/'+s.board);const raw=Array.isArray(data)?data:data?.jobs;const normalized=normalizeBoard(data,s);scanned+=raw.length;rows.push(...normalized);read++;}
  catch{warnings.push(source.company+' — board unavailable or unsupported response');}
  onProgress({read,scanned,processed:read+warnings.length});
 }
 return {rows,read,scanned,warnings};
}
