import test from 'node:test';
import assert from 'node:assert/strict';
import {supportedTarget,approvedForm} from './approval.mjs';
const gh='https://job-boards.greenhouse.io/example/jobs/123';
const lever='https://jobs.lever.co/example/12345678-1234-1234-1234-123456789abc';
test('submission targets bind the same provider and job',()=>{
 assert.equal(supportedTarget(gh,gh),true);
 assert.equal(supportedTarget(lever+'/apply',lever),true);
 assert.equal(supportedTarget(gh.replace('123','124'),gh),false);
 assert.equal(supportedTarget('https://job-boards.greenhouse.io.evil.test/example/jobs/123',gh),false);
 assert.equal(supportedTarget('https://jobs.ashbyhq.com/example/123',gh),false);
});
test('form guard rejects changed URLs, captcha and ambiguous forms',async()=>{
 const old={location:globalThis.location,document:globalThis.document,getComputedStyle:globalThis.getComputedStyle};
 try{
  globalThis.location={href:gh};
  globalThis.document={querySelector:()=>({}),forms:[]};
  assert.match((await approvedForm(gh+'/different')).error,/changed/);
  assert.match((await approvedForm(gh)).error,/CAPTCHA/);
  globalThis.document.querySelector=()=>null;
  assert.match((await approvedForm(gh)).error,/native application form/);
 }finally{for(const [k,v] of Object.entries(old)){if(v===undefined)delete globalThis[k];else globalThis[k]=v;}}
});
test('changed form is blocked and approved unchanged form clicks once only',async()=>{
 const old={location:globalThis.location,document:globalThis.document,getComputedStyle:globalThis.getComputedStyle};
 let clicks=0;
 const common={disabled:false,closest:()=>null,getClientRects:()=>[{}],getAttribute:()=>null,labels:[],isConnected:true};
 const email={...common,tagName:'INPUT',type:'email',value:'test@example.test',name:'email',id:'email',required:true,willValidate:true,validity:{valid:true}};
 const button={...common,tagName:'BUTTON',type:'submit',textContent:'Submit application',click:()=>clicks++};
 const form={...common,elements:[email,button],target:'',action:gh,method:'post',querySelector:()=>null,checkValidity:()=>true,dataset:{}};
 try{
  globalThis.location={href:gh};
  globalThis.document={querySelector:()=>null,forms:[form],getElementById:()=>null};
  globalThis.getComputedStyle=()=>({visibility:'visible',display:'block'});
  const preview=await approvedForm(gh);assert.equal(preview.invalid,0);assert.equal(clicks,0);
  email.value='different@example.test';
  assert.match((await approvedForm(gh,'submit',{hash:preview.hash})).error,/changed/);
  assert.equal(clicks,0);
  const next=await approvedForm(gh);
  assert.equal((await approvedForm(gh,'submit',{hash:next.hash})).attempted,true);assert.equal(clicks,1);
  assert.match((await approvedForm(gh,'submit',{hash:next.hash})).error,/already attempted/);assert.equal(clicks,1);
  form.action='https://example.test/submit';
  assert.match((await approvedForm(gh)).error,/destination/);
 }finally{for(const [k,v] of Object.entries(old)){if(v===undefined)delete globalThis[k];else globalThis[k]=v;}}
});
