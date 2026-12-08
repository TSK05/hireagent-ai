export const SAFE_KEYS=['fullName','givenName','familyName','email','phone','linkedin','github','portfolio'];
const LABELS={fullName:['full name','your full name','legal name'],givenName:['first name','given name'],familyName:['last name','family name','surname'],email:['email','email address','e mail','e mail address'],phone:['phone','phone number','mobile','mobile number','telephone'],linkedin:['linkedin','linkedin profile','linkedin profile url','linkedin url'],github:['github','github profile','github url'],portfolio:['portfolio','portfolio url','portfolio website','personal website','website']};
const AUTO={'name':'fullName','given-name':'givenName','family-name':'familyName','email':'email','tel':'phone'};
export function normalize(s){return String(s||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();}
export function targetUrl(value){const u=new URL(value);if(u.protocol!=='https:'||u.username||u.password)throw new Error('Use the exact HTTPS employer application page.');u.hash='';return u.href;}
export function parsePacket(raw){
 let p;try{p=JSON.parse(raw);}catch{throw new Error('Paste the JSON packet copied from HireAgent.');}
 if(!p||p.version!==1||!p.job||typeof p.job.url!=='string'||!p.fields||typeof p.fields!=='object')throw new Error('Invalid HireAgent packet.');
 const target=targetUrl(p.target||p.job.url);targetUrl(p.job.url);
 const fields={};for(const k of SAFE_KEYS){if(typeof p.fields[k]==='string'&&p.fields[k].trim())fields[k]=p.fields[k].trim().slice(0,500);}
 const letter=typeof p.letter==='string'&&p.letter.length<=10000&&!/\[[^\]]+\]/.test(p.letter)?p.letter.trim():'';
 return {target,jobUrl:targetUrl(p.job.url),fields,letter};
}
export function propose(descriptors,packet){
 const rows=[];
 for(const d of descriptors){
  const label=normalize(d.label);
  if(!label||/\b(password|passcode|captcha|consent|agree|gender|race|ethnicity|disability|veteran|religion|citizenship|visa|sponsor|authorization|salary|ssn|passport|identity|birth|age|bank|payment|credit|login|sign in)\b/.test(label))continue;
  let key=Object.keys(LABELS).find(k=>LABELS[k].includes(label));
  const auto=AUTO[d.autocomplete];if(key&&auto&&key!==auto)continue;
  if(!key&&['cover letter','cover letter text'].includes(label)&&d.type==='textarea'&&packet.letter)key='letter';
  if(!key)continue;
  const value=key==='letter'?packet.letter:packet.fields[key];
  if(!value||d.maxLength>=0&&value.length>d.maxLength)continue;
  if(d.type==='email'&&key!=='email'||d.type==='tel'&&key!=='phone'||d.type==='url'&&!['linkedin','github','portfolio'].includes(key))continue;
  rows.push({descriptor:d,value});
 }
 // Ambiguous duplicate labels are left for manual entry.
 return rows.filter(row=>rows.filter(other=>normalize(other.descriptor.label)===normalize(row.descriptor.label)).length===1);
}
