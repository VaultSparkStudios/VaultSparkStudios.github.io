// Synthetic UNIT inputs only: the RFC 6238 published test key, never a real account.
import test from 'node:test';import assert from 'node:assert/strict';
import {base32Decode,hotp,freshStep,stepAt,STEP_MS,MIN_REMAINING_MS} from '../scripts/lib/stage-test-account-totp.mjs';
import {parseArgs,stageCommand,classifyLine,finishPublishedInput,STAGE_MODE,CAPABILITY} from '../scripts/stage-test-account-signin.mjs';

const RFC_KEY=Buffer.from('12345678901234567890','ascii');

test('codes match the RFC 6238 SHA-1 reference values',()=>{
 for(const [seconds,expected] of [[59,'94287082'],[1111111109,'07081804'],[1111111111,'14050471'],[1234567890,'89005924'],[2000000000,'69279037'],[20000000000,'65353130']]){
  assert.equal(hotp(RFC_KEY,stepAt(seconds*1000),8),expected);
  assert.equal(hotp(RFC_KEY,stepAt(seconds*1000)),expected.slice(2));
 }
});

test('base32 secrets decode the way authenticator apps read them',()=>{
 assert.deepEqual(base32Decode('GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ'),RFC_KEY);
 assert.deepEqual(base32Decode('gezd gnbv gy3t qojq gezd gnbv gy3t qojq'),RFC_KEY);
 for(const bad of ['','SHORT','GEZDGNBVGY3TQOJ1GEZDGNBV',null])assert.throws(()=>base32Decode(bad),/base32/);
});

test('a code is never reused and never sent in the last seconds of its step',()=>{
 const start=100*STEP_MS;
 assert.deepEqual(freshStep(start+1000),{step:100,waitMs:0});
 assert.deepEqual(freshStep(start+STEP_MS-MIN_REMAINING_MS+1),{step:101,waitMs:MIN_REMAINING_MS-1});
 assert.deepEqual(freshStep(start+1000,100),{step:101,waitMs:STEP_MS-1000});
 assert.deepEqual(freshStep(start+1000,99),{step:100,waitMs:0});
 let last=-1,now=start;
 for(let i=0;i<4;i++){const f=freshStep(now,last);assert.ok(f.step>last);now+=f.waitMs+2000;last=f.step;}
});

test('the wrapper accepts only the staging run arguments',()=>{
 const ok={'source-commit':'a'.repeat(40),'runtime-bindings':'.cache/S419/x.json','runtime-bindings-sha256':'b'.repeat(64),channel:'chrome'};
 const argv=o=>Object.entries(o).map(([k,v])=>`--${k}=${v}`);
 assert.deepEqual(parseArgs(argv(ok)),ok);
 for(const change of [{'actor-ready':'existing-authorized-manual-totp'},{channel:'firefox'},{channel:'msedge'},{'source-commit':'HEAD'},{'runtime-bindings':'../elsewhere.json'},{'runtime-bindings':'C:/x.json'},{'context':'production'}])
  assert.throws(()=>parseArgs(argv({...ok,...change})),/stage-test-account:/);
 assert.throws(()=>parseArgs([...argv(ok),'--channel=chrome']),/duplicate-argument/);
 assert.throws(()=>parseArgs(['--observe-production-postflight',...argv(ok)]),/argument-shape/);
 const command=stageCommand(ok);
 assert.equal(command[1],STAGE_MODE);
 assert.equal(command.at(-1),'--actor-ready=existing-authorized-actor');
 assert.ok(!command.some(a=>/production/.test(a)));
 assert.equal(CAPABILITY,'website.stage-test-account');
});

test('only the code prompt is answered and an email prompt stops the run',()=>{
 assert.equal(classifyLine(JSON.stringify({scope:'current-stage-provider-totp',ready:true,oneUse:true,rawAuthMaterialLogged:false})),'code-prompt');
 assert.equal(classifyLine(JSON.stringify({scope:'current-stage-provider-totp',ready:false,oneUse:true})),'other');
 assert.equal(classifyLine(JSON.stringify({scope:'current-stage-provider-email-send',ready:true})),'email-prompt');
 assert.equal(classifyLine(JSON.stringify({scope:'current-stage-provider-email-link',ready:true})),'email-prompt');
 assert.equal(classifyLine('plain text'),'other');
});

test('a final staging publication closes the waiting input pipe exactly once',()=>{
 const receipt=JSON.stringify({id:12345678901,sha256:'a'.repeat(64)});
 let ends=0;
 const input={end(){this.writableEnded=true;ends++;}};
 assert.equal(finishPublishedInput(receipt,input),true);
 assert.equal(finishPublishedInput(receipt,input),false);
 assert.equal(ends,1);
});

test('prompts, partial output and unrelated records leave staging input open',()=>{
 const sha256='b'.repeat(64);
 const input={end(){assert.fail('premature end of input');}};
 for(const value of [{scope:'current-stage-provider-totp',oneUse:true,ready:true},
  {id:42},{sha256},{id:'42',sha256},{id:0,sha256},{id:-1,sha256},
  {id:Number.MAX_SAFE_INTEGER+1,sha256},{id:42,sha256:sha256.slice(1)},
  {id:42,sha256:'x'.repeat(64)},{id:42,sha256,partial:true}]){
  assert.equal(finishPublishedInput(JSON.stringify(value),input),false);
 }
 const receipt=JSON.stringify({id:42,sha256});
 for(const line of ['','progress',receipt.slice(0,-1),receipt+receipt]){
  assert.equal(finishPublishedInput(line,input),false);
 }
 assert.equal(finishPublishedInput(receipt,{...input,destroyed:true}),false);
});
