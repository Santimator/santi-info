import { test } from 'node:test';
import assert from 'node:assert/strict';
import worker from '../contact-worker.mjs';

const origin = 'https://consciousness.santimj.com';
const form = {category:'suggest',reference:'DOI or title',message:'A useful case series',reply:'',company:''};
const env = {
  CONTACT_TO:'editor@example.org',
  CONTACT_LIMIT:{limit:async()=>({success:true})}
};
function submit(changes={}, config={}, source=origin) {
  const body = JSON.stringify({...form,...changes});
  return worker.fetch(new Request(origin+'/api/contact', {
    method:'POST',body,headers:{Origin:source,'Content-Type':'application/json','Content-Length':String(Buffer.byteLength(body))}
  }), {...env,...config});
}

test('Both categories go to the server recipient only', async()=>{
  for (const category of ['suggest','review']) {
    const sent=[];
    const result = await submit({category,to:'other@example.org',subject:'override',reply:'visitor@example.org'},
      {CONTACT_MAIL:{send:async m=>sent.push(m)}});
    assert.equal(result.status,204);
    assert.equal(sent.length,1);
    assert.equal(sent[0].to,env.CONTACT_TO);
    assert.match(sent[0].subject,category==='review'?/review/:/suggestion/);
    assert.match(sent[0].text,/visitor@example.org/);
    assert.equal(await result.text(),'');
  }
});
test('Reject invalid input, automated submissions and cross-site requests',async()=>{
  let sends=0;
  const config={CONTACT_MAIL:{send:async()=>sends++}};
  for (const payload of [{category:'toString'},{message:' '},{message:'q'.repeat(2501)},{reply:'bad\nemail@example.org'},{reference:''},{company:'bot'}])
    assert.equal((await submit(payload,config)).status,400);
  assert.equal((await submit({message:'x'.repeat(17000)},config)).status,413);
  assert.equal((await submit({},config,'https://other.example')).status,403);
  assert.equal((await submit({},{...config,CONTACT_LIMIT:{limit:async()=>({success:false})}})).status,429);
  assert.equal(sends,0);
});
test('Never confirm or expose the address on missing configuration or mail failure',async()=>{
  const config={CONTACT_MAIL:{send:async()=>{throw new Error(env.CONTACT_TO)}}};
  for (const cfg of [{},{...config,CONTACT_TO:''},config]) {
    const result=await submit({},cfg);
    assert.equal(result.status,503);
    assert.equal(await result.text(),'');
  }
  assert.equal((await worker.fetch(new Request(origin+'/api/contact'),{...env,...config})).status,204);
});
