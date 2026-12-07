// Only reads message metadata; OAuth tokens remain in the mounted component's memory.
export const SCOPE='https://www.googleapis.com/auth/gmail.readonly';
export const QUERY='newer_than:30d -in:trash -in:spam -in:sent {subject:interview subject:recruiter subject:application subject:assessment subject:shortlisted subject:offer subject:rejected subject:rejection}';
let loading;
export function loadGoogle(){
 if(window.google?.accounts?.oauth2)return Promise.resolve();
 if(!loading)loading=new Promise((resolve,reject)=>{
  const s=document.createElement('script');s.src='https://accounts.google.com/gsi/client';s.async=true;
  s.onload=()=>{if(window.google?.accounts?.oauth2)resolve();else{loading=null;s.remove();reject(new Error('Google library unavailable.'));}};
  s.onerror=()=>{loading=null;s.remove();reject(new Error('Could not load Google authorization.'));};
  document.head.appendChild(s);
 });
 return loading;
}
export function validClientId(v){return /^\d+-[A-Za-z0-9_-]+\.apps\.googleusercontent\.com$/.test(v.trim());}
export function connect(clientId,success,failure){
 if(!validClientId(clientId))throw new Error('Enter a valid Google Web OAuth client ID.');
 const oauth=window.google?.accounts?.oauth2;if(!oauth)throw new Error('Enable Google sign-in first.');
 oauth.initTokenClient({client_id:clientId.trim(),scope:SCOPE,include_granted_scopes:false,
 callback:r=>{if(r.error||!r.access_token||!oauth.hasGrantedAllScopes(r,SCOPE)){failure('Gmail read-only consent was not granted.');return;}success({token:r.access_token,expires:Date.now()+(Number(r.expires_in)||3600)*1000});},
 error_callback:()=>failure('Google sign-in did not complete. Try again.')
 }).requestAccessToken({prompt:'select_account'});
}
async function get(path,token,fetcher){
 const res=await fetcher('https://gmail.googleapis.com/gmail/v1/users/me'+path,{headers:{Authorization:'Bearer '+token},cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer'});
 if(!res.ok)throw new Error(res.status===401?'Authorization expired; reconnect Gmail.':res.status===403?'Gmail access denied; check API enablement and consent.':'Gmail request failed ('+res.status+').');
 return res.json();
}
export function classify(subject){
 if(/\b(rejection|rejected|not selected|unsuccessful|not moving forward)\b/i.test(subject))return 'Possible rejection';
 if(/\b(interview|assessment|screening)\b/i.test(subject))return 'Possible interview or assessment';
 if(/\b(offer|shortlisted)\b/i.test(subject))return 'Possible update';
 return 'Application / recruiter';
}
export function parseMessage(m){
 const headers=Array.isArray(m.payload?.headers)?m.payload.headers:[];
 const h=n=>String(headers.find(x=>x.name?.toLowerCase()===n.toLowerCase())?.value||'').slice(0,500);
 const subject=h('Subject')||'(No subject)';
 const n=Number(m.internalDate);const received=Number.isFinite(n)&&n>0&&n<8640000000000000?new Date(n).toISOString():'';
 return {id:String(m.id),subject,from:h('From'),received,category:classify(subject)};
}
export async function fetchRecruiterMail(token,fetcher=fetch){
 const q=new URLSearchParams({q:QUERY,maxResults:'25'});
 const list=await get('/messages?'+q,token,fetcher);
 const ids=(list.messages||[]).slice(0,25).map(m=>m.id).filter(id=>typeof id==='string'&&id.length>0);
 const messages=[];let failed=0;
 for(const id of ids){
  const p=new URLSearchParams({format:'metadata',fields:'id,internalDate,payload(headers(name,value))'});
  p.append('metadataHeaders','Subject');p.append('metadataHeaders','From');
  try{messages.push(parseMessage(await get('/messages/'+encodeURIComponent(id)+'?'+p,token,fetcher)));}catch{failed++;}
 }
 return {messages:messages.sort((a,b)=>b.received.localeCompare(a.received)),failed,more:!!list.nextPageToken};
}
export function dueState(date,today){
 if(!date)return 'No date';
 return date<today?'Overdue':date===today?'Due today':'Upcoming';
}
