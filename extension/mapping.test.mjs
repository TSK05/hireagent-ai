import test from 'node:test';
import assert from 'node:assert/strict';
import {parsePacket,propose,targetUrl} from './mapping.mjs';
const url='https://example.com/apply?id=1';
const packet=parsePacket(JSON.stringify({version:1,job:{url},target:url,fields:{givenName:'Example',email:'test@example.com',salary:'not approved'},letter:'Reviewed letter'}));
const field=(index,label,type='text',maxLength=-1)=>({index,label,type,maxLength,autocomplete:'',name:'',id:''});
test('packet binds exact HTTPS page and excludes sensitive profile fields',()=>{
 assert.equal(packet.target,url);assert.equal(packet.fields.salary,undefined);
 assert.equal(targetUrl(url+'#form'),url);assert.notEqual(targetUrl(url.replace('id=1','id=2')),url);
 assert.throws(()=>targetUrl('http://example.com/apply'));
});
test('propose only exact approved labels and text types',()=>{
 const rows=propose([field(0,'First name *'),field(1,'Email address','email'),field(2,'Salary'),field(3,'Work authorization'),field(4,'Confirm email address'),field(5,'Cover letter','textarea'),field(6,'Email address','text',2)],packet);
 assert.deepEqual(rows.map(x=>x.descriptor.index),[0,1,5]);
});
test('duplicate label and placeholder draft stay manual',()=>{
 assert.equal(propose([field(1,'First name'),field(2,'First name')],packet).length,0);
 const p=parsePacket(JSON.stringify({version:1,job:{url},fields:{},letter:'[Your name]'}));assert.equal(p.letter,'');
});
