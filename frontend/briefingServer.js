import {mkdirSync,readFileSync,writeFileSync,renameSync,unlinkSync,statSync} from 'node:fs';
import {homedir} from 'node:os';
import {join} from 'node:path';
import {DEFAULT,validateConfig,due,buildBriefing} from './briefing.js';
import {dayKey} from './src/daily.js';
export function briefingScheduler(){
 return {name:'hireagent-briefing-scheduler',configureServer(server){
  const dir=join(homedir(),'.hireagent'),file=join(dir,'briefing.json');
  let state={...DEFAULT},running=false,stopped=false,closed=false,problem='';
  try{
   mkdirSync(dir,{recursive:true,mode:0o700});
   if((statSync(dir).mode&0o077)!==0)throw Error('Private directory permissions must be 700.');
   const saved=JSON.parse(readFileSync(file,'utf8'));
   if((statSync(file).mode&0o077)!==0)throw Error('Briefing file permissions must be 600.');
   const config=validateConfig(saved);
   state={...DEFAULT,...config,lastDay:typeof saved.lastDay==='string'?saved.lastDay:'',report:saved.report||null};
  }catch(e){if(e.code!=='ENOENT')problem='Private scheduler configuration could not be loaded. Check ~/.hireagent permissions and configuration.';}
  function persist(next){
   if(problem)throw Error(problem);
   const temp=file+'.tmp-'+process.pid;
   try{writeFileSync(temp,JSON.stringify(next),{mode:0o600,flag:'wx'});renameSync(temp,file);state=next;}finally{try{unlinkSync(temp);}catch{}}
  }
  const snapshot=()=>({enabled:state.enabled,hasFacts:!!state.facts,lastDay:state.lastDay,report:state.report,running,problem});
  async function request(path,body){
   if(closed)throw Error('Scheduler stopped.');
   const res=await fetch('http://127.0.0.1:5173'+path,{method:body?'POST':'GET',headers:{'X-HireAgent-Local':'1','Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{}),redirect:'error',signal:AbortSignal.timeout(body?210000:20000)});
   if(!res.ok)throw Error('Local request failed: '+res.status);
   return res.json();
  }
  async function run(){
   if(closed||running||!state.enabled||problem)return;
   running=true;stopped=false;
   const facts=state.facts,day=dayKey();
   try{
    persist({...state,lastDay:day,report:{day,status:'running',startedAt:new Date().toISOString(),shortlist:[],warnings:[]}});
    const report=await buildBriefing({facts,request,stopped:()=>stopped||closed||!state.enabled});
    if(!stopped&&!closed&&state.enabled)persist({...state,report});
   }catch{
    if(!stopped&&!closed&&state.enabled){try{persist({...state,report:{day,status:'failed',finishedAt:new Date().toISOString(),shortlist:[],warnings:['Briefing failed. Check the backend and local services, then run manually.']}});}catch{problem='Unable to save briefing state.';}}
   }finally{running=false;}
  }
  const timer=setInterval(()=>{if(!problem&&!running&&due(state))void run();},30000);
  server.httpServer?.once('close',()=>{closed=true;stopped=true;clearInterval(timer);});
  server.middlewares.use(async(req,res,next)=>{
   if(!req.url?.startsWith('/briefing/'))return next();
   const send=(status,data)=>{res.statusCode=status;res.setHeader('Content-Type','application/json');res.setHeader('Cache-Control','no-store');res.end(JSON.stringify(data));};
   const origin=req.headers.origin;
   if(req.headers['x-hireagent-local']!=='1'||(origin&&!['http://localhost:5173','http://127.0.0.1:5173'].includes(origin))||['cross-site','same-site'].includes(req.headers['sec-fetch-site']))return send(403,{message:'Local request required.'});
   if(req.url==='/briefing/status'&&req.method==='GET')return send(200,snapshot());
   if(req.method!=='POST'||!String(req.headers['content-type']||'').startsWith('application/json'))return send(404,{message:'Unknown briefing action.'});
   try{
    let raw='',size=0;
    for await(const chunk of req){size+=chunk.length;if(size>32000)return send(413,{message:'Input too large.'});raw+=chunk.toString();}
    const body=JSON.parse(raw||'{}');
    if(req.url==='/briefing/config'){
     const config=validateConfig(body);
     if(config.enabled&&running)return send(409,{message:'Stop or finish the current run before changing the facts snapshot.'});
     if(!config.enabled){stopped=true;persist({...DEFAULT,lastDay:state.lastDay});}
     else persist({...state,...config,report:null});
     return send(200,snapshot());
    }
    if(req.url==='/briefing/run'){
     if(!state.enabled||running||problem)return send(409,{message:problem||'Enable the scheduler first or wait for the current run to finish.'});
     void run();return send(202,snapshot());
    }
    return send(404,{message:'Unknown briefing action.'});
   }catch(e){return send(400,{message:e.message||'Unable to update scheduler.'});}
  });
 }};
}
