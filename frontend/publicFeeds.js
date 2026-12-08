// Only read public provider feeds, never arbitrary user-supplied URLs.
export function feedTarget(path){
 const m=/^\/public-feeds\/(greenhouse|greenhouse-full|lever|lever-eu|ashby)\/([a-zA-Z0-9_-]{1,100})$/.exec(path);
 if(!m)return null;
 const [,provider,board]=m;
 if(provider==='ashby')return 'https://api.ashbyhq.com/posting-api/job-board/'+board;
 if(provider==='greenhouse-full')return 'https://boards-api.greenhouse.io/v1/boards/'+board+'/jobs?content=true';
 return provider==='greenhouse'?'https://boards-api.greenhouse.io/v1/boards/'+board+'/jobs':(provider==='lever-eu'?'https://api.eu.lever.co':'https://api.lever.co')+'/v0/postings/'+board+'?mode=json';
}
export function publicFeeds(){
 return {name:'hireagent-read-only-public-feeds',configureServer(server){
  let active=0;
  server.middlewares.use(async(req,res,next)=>{
   if(!req.url?.startsWith('/public-feeds/'))return next();
   const reply=(status,value)=>{res.statusCode=status;res.setHeader('Content-Type','application/json');res.setHeader('Cache-Control','no-store');res.end(JSON.stringify(value));};
   const target=feedTarget(req.url);
   if(req.method!=='GET'||req.headers['x-hireagent-local']!=='1'||!target||['cross-site','same-site'].includes(req.headers['sec-fetch-site'])||(req.headers.origin&&!['http://localhost:5173','http://127.0.0.1:5173'].includes(req.headers.origin)))return reply(400,{message:'Invalid feed request'});
   if(active>=2)return reply(429,{message:'Feed check busy; retry later.'});
   active++;
   try{
    const upstream=await fetch(target,{redirect:'error',signal:AbortSignal.timeout(12000),headers:{Accept:'application/json'}});
    if(!upstream.ok)return reply(502,{message:'Provider unavailable ('+upstream.status+')'});
    const reader=upstream.body.getReader();let size=0;const chunks=[];
    while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>8*1024*1024){await reader.cancel();throw new Error('Feed too large');}chunks.push(Buffer.from(value));}
    const data=JSON.parse(Buffer.concat(chunks).toString('utf8'));
    return reply(200,data);
   }catch{return reply(502,{message:'Provider check failed; listing status unknown.'});}finally{active--;}
  });
 }};
}
