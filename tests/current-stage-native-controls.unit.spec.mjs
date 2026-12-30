// Synthetic UNIT input/DOM/SDK fixtures, never authenticated acceptance.
import test from 'node:test';import assert from 'node:assert/strict';import {PassThrough} from 'node:stream';import fs from 'node:fs';
import {runInNewContext} from 'node:vm';
import {assertControls,assertProbe,sdkProbeDom,checkProductionControlsAndProbe,dropdownLogout,assertAccountChoice,providerChoiceDom,controlsDom,assertBackendRecognition,eternalProbeDom} from '../scripts/lib/current-stage-native-controls.mjs';
import {launchOptions} from '../scripts/lib/current-stage-native-launcher.mjs';
import {ceremonyMode,manualPasskeyLaunchOptions,manualSigninLaunchOptions,waitForManualPasskey,waitForManualTotp,MANUAL_PASSKEY_READINESS,MANUAL_PASSKEY_TIMEOUT_MS,MANUAL_TOTP_READINESS} from '../scripts/lib/current-stage-native-manual.mjs';
import {executeCurrentStageNativePair,openInvestorUpdates,returnFromAdmin} from '../scripts/lib/current-stage-native-factory.mjs';
import {validateTotpEnvelope,providerReturnBinding,readOneTimeTotp,validateProviderSwitch,providerSwitchDom,followProviderAccountSwitch,validateMethodEnvelope,validateEmailEnvelope,validateMagicLink,openManualTotpSignin} from '../scripts/lib/current-stage-native-entry.mjs';
const controls=()=>({sdkSessionPresent:true,identityMatches:true,chipVisible:true,menuVisible:true,guestControlsVisible:false,badge:'MEMBER',dropdownSignoutVisible:true,anotherAccountLinkValid:true});
const free=()=>({status:403,code:'membership_required',access:{authenticated:true,planKey:'free',isSparked:false}});
test('investor verification finishes dashboard reads before leaving and keeps the reauthenticated updates page',async()=>{
 const origin='https://portal.example',events=[];
 let url=origin+'/investor-portal/';
 const observer={async drain(){events.push('drain');}};
 const page={url:()=>url,locator(selector){
  assert.match(selector,/#latestUpdateArea \.inv-update-row/);
  assert.match(selector,/#latestUpdateArea \.inv-empty/);
  return {first:()=>({async waitFor(options){assert.equal(options.state,'attached');events.push('rendered');}})};
 },async goto(next){events.push('navigate');url=next;}};
 await openInvestorUpdates(page,observer,origin);
 assert.equal(url,origin+'/investor-portal/updates/');
 url+='?returning=1';
 await openInvestorUpdates(page,observer,origin);
 assert.deepEqual(events,['rendered','drain','navigate']);
 url=origin+'/investor-portal/';
 await assert.rejects(openInvestorUpdates(page,{async drain(){throw Error('unavailable');}},origin),/unavailable/);
 assert.equal(url,origin+'/investor-portal/');
 url='https://elsewhere.example/investor-portal/';
 await assert.rejects(openInvestorUpdates(page,observer,origin),/investor-return-origin/);
});
test('leaving the admin page waits for its last investor read and still fails closed',async()=>{
 const source=fs.readFileSync(new URL('../scripts/lib/current-stage-native-factory.mjs',import.meta.url),'utf8');
 assert.match(source,/await observer\.verifyAdminUi\(\);\s*await returnFromAdmin\(page,observer,PRODUCTION_TARGET\.stage\);/);
 const origin='https://portal.example',admin=origin+'/investor-portal/admin/';
 const run=async({idle=async()=>{},drain=async()=>{},from=admin}={})=>{
  const events=[];let url=from;
  const page={url:()=>url,async waitForLoadState(state,options){assert.equal(state,'networkidle');assert.ok(options.timeout<=15000);events.push('idle');await idle();},async goto(next){events.push('navigate');url=next;}};
  const observer={async drain(){events.push('drain');await drain();}};
  let error=null;try{await returnFromAdmin(page,observer,origin);}catch(e){error=e.message;}
  return{events,url,error};
 };
 const good=await run();
 assert.deepEqual(good,{events:['idle','drain','navigate'],url:origin+'/investor-portal/updates/',error:null});
 const busy=await run({idle:async()=>{throw Object.assign(Error('still busy'),{name:'TimeoutError'});}});
 assert.deepEqual(busy.events,['idle','drain','navigate']);
 for(const bad of [{idle:async()=>{throw Error('page closed');}},{drain:async()=>{throw Error('unavailable');}}]){
  const r=await run(bad);assert.ok(r.error);assert.equal(r.url,admin);assert.ok(!r.events.includes('navigate'));
 }
 for(const from of [origin+'/investor-portal/','https://elsewhere.example/investor-portal/admin/']){
  const r=await run({from});assert.match(r.error,/admin-return-origin/);assert.deepEqual(r.events,[]);
 }
});
test('synthetic changed controls and actual-tier probe shapes pass',()=>{assert.equal(assertControls(controls()).badge,'MEMBER');assert.equal(assertProbe(free(),'MEMBER').modelGenerationRequested,false);assert.ok(assertProbe({status:200,probe:true,access:{authenticated:true,planKey:'vault_sparked',isSparked:true}},'SPARKED'));});
test('guest controls, wrong identity, pending tier, missing new actions refuse',()=>{for(const k of ['sdkSessionPresent','identityMatches','chipVisible','menuVisible','dropdownSignoutVisible','anotherAccountLinkValid']){const s=controls();s[k]=false;assert.throws(()=>assertControls(s));}for(const changes of [{guestControlsVisible:true},{badge:'ACCOUNT'},{badge:'UNKNOWN'}])assert.throws(()=>assertControls({...controls(),...changes}));});
test('anonymous403, paid cap0 and backend/UI mismatch are not genuine tier proof',()=>{assert.throws(()=>assertProbe({...free(),access:{...free().access,authenticated:false}},'MEMBER'),/authentication-unproved/);assert.throws(()=>assertProbe({status:503,code:'cap_exceeded'},'SPARKED'),/incomplete/);assert.throws(()=>assertProbe(free(),'ETERNAL'),/tier-mismatch/);assert.throws(()=>assertProbe({...free(),access:{...free().access,planKey:null}},'MEMBER'),/tier-unresolved/);});
test('SDK probe uses existing real-session API shape, only probe body and no token return',async()=>{const prior=globalThis.window;let invocation;globalThis.window={VSSupabase:{auth:{getSession:async()=>({data:{session:{access_token:'UNIT-ONLY-NOT-A-CREDENTIAL',user:{id:'UNIT-USER'}}}})},functions:{invoke:async(...args)=>(invocation=args,{data:free(),error:{context:{status:403,text:async()=>JSON.stringify(free())}}})}}};try{const r=await sdkProbeDom();assert.deepEqual(invocation,['ask-ignis',{body:{probe:true}}]);assert.equal(r.access.authenticated,true);assert.ok(!JSON.stringify(r).includes('UNIT-ONLY'));}finally{globalThis.window=prior;}});
test('missing SDK session refuses without issuing probe',async()=>{const prior=globalThis.window;let calls=0;globalThis.window={VSSupabase:{auth:{getSession:async()=>({data:{}})},functions:{invoke:async()=>{calls++;}}}};try{await assert.rejects(sdkProbeDom,/actual-sdk-session/);assert.equal(calls,0);}finally{globalThis.window=prior;}});
test('probe diagnostics distinguish a gateway response from a transport failure without retaining raw data', async () => {
 const prior=globalThis.window;
 const invoke=async () => ({
  error:{name:'FunctionsHttpError',context:new Response(JSON.stringify({code:'auth_required',message:'UNIT-PRIVATE'}),{status:401,headers:{'X-Vss-Stage-Worker':'UNIT-RAW-HEADER'}})},
 });
 globalThis.window = {VSSupabase:{auth:{getSession:async()=>({data:{session:{user:{id:'UNIT-ACTOR'},access_token:'UNIT-TOKEN'}}})},functions:{invoke}}};
 try {
  const response=await sdkProbeDom();
  assert.deepEqual(response,{status:401,sdkError:'FunctionsHttpError',stageDispatcherHeaderVisible:true,code:'auth_required',probe:false,access:null});
  assert.throws(()=>assertProbe(response,'MEMBER'),/backend-authentication-unproved/);
  window.VSSupabase.functions.invoke=async()=>({error:{name:'FunctionsFetchError',context:new TypeError('UNIT-PRIVATE')}});
  const transport=await sdkProbeDom();
  assert.deepEqual(transport,{status:null,sdkError:'FunctionsFetchError',stageDispatcherHeaderVisible:false,code:null,probe:false,access:null});
  assert.throws(()=>assertProbe(transport,'MEMBER'),/backend-authentication-unproved/);
 } finally {globalThis.window=prior;}
});
// Run the same self-contained function Playwright serializes, with a fresh
// synthetic SDK and browser clock. No real browser, credential or network.
const limiterCode='ai_request_limit_unavailable';
const probeHttp=(status=503,body={code:limiterCode},retryAfter=null,name='FunctionsHttpError')=>({
 error:{name,context:new Response(typeof body==='string'?body:JSON.stringify(body),{
  status,headers:retryAfter===null?{}:{'Retry-After':retryAfter},
 })},
});
const probeSession=number=>({data:{session:{user:{id:'UNIT-USER'},access_token:'UNIT-TOKEN-'+number}}});
function probeClock(t){
 t.mock.timers.enable({apis:['setTimeout','Date'],now:100000});
 return async ms=>{t.mock.timers.tick(ms);await new Promise(resolve=>setImmediate(resolve));};
}
function probeBrowser(invoke,getSession=probeSession){
 const calls=[],reads=[],window={VSObeliskIdentity:{sub:'UNIT-SUBJECT',supabaseUserId:'UNIT-USER'}};
 window.VSSupabase={
  auth:{getSession:async()=>{reads.push(Date.now());return getSession(reads.length,window);}},
  functions:{invoke:async(...args)=>{
   assert.deepEqual(structuredClone(args),['ask-ignis',{body:{probe:true}}]);
   calls.push(Date.now());
   return invoke(calls.length,window);
  }},
 };
 const run=runInNewContext('('+sdkProbeDom.toString()+')',{window,Date,setTimeout,clearTimeout});
 const check=(deadline,badge='MEMBER',eternal=null)=>checkProductionControlsAndProbe({
  url:()=> 'https://vaultsparkstudios.com/vault-member/',
  waitForFunction:async()=>{},locator:()=>({click:async()=>{}}),
  evaluate:async(fn,arg)=>{
   if(fn===controlsDom)return {...controls(),badge};
   if(fn===eternalProbeDom&&eternal)return eternal();
   assert.equal(fn,sdkProbeDom);
   assert.equal(arg,deadline);
   return run(arg);
  },
 },deadline);
 return {run,check,calls,reads,window};
}
test('only a temporary Ask limiter refusal retries the same non-billable probe after the service delay',async t=>{
 const tick=probeClock(t);
 for(const [header,wait] of [[null,5000],['5',5000],['1',5000],['7',7000]]){
  const before=Date.now();
  const f=probeBrowser(n=>n===1?probeHttp(503,{code:limiterCode,message:'UNIT-PRIVATE'},header):probeHttp(403,free()));
  const proof=f.check(before+45000);
  await tick(0);await tick(wait-1);
  assert.deepEqual(f.reads,[before]);assert.deepEqual(f.calls,[before]);
  await tick(1);
  const result=await proof;
  assert.deepEqual(f.reads,[before,before+wait]);assert.deepEqual(f.calls,f.reads);
  assert.equal(result.probe.askProbeSucceeded,true);assert.equal(result.probe.modelGenerationRequested,false);
  assert.doesNotMatch(JSON.stringify(result),/UNIT-/);
 }
});
test('the second limiter refusal is final, sanitized and never eligible for Eternal fallback',async t=>{
 const tick=probeClock(t),f=probeBrowser(()=>probeHttp(503,{code:limiterCode,message:'UNIT-RAW'}));
 const refused=assert.rejects(f.check(Date.now()+45000,'ETERNAL'),error=>{
  assert.equal(error.message,'current-controls:ask-limiter-unavailable');
  assert.deepEqual(structuredClone(error.probeDiagnostics),{
   ask:{status:503,sdkError:'FunctionsHttpError',stageDispatcherHeaderVisible:false,code:limiterCode,probe:false,access:null},
   eternal:null,
  });
  return true;
 });
 await tick(0);await tick(5000);await refused;await tick(60000);
 assert.deepEqual(f.calls,[100000,105000]);assert.deepEqual(f.reads,f.calls);
});
test('stale, missing, anonymous or changed sessions and changed Obelisk subjects cannot retry Ask',async t=>{
 const tick=probeClock(t);
 for(const change of [
  s=>{s.error={message:'UNIT-ERROR'};},s=>{s.data.session=null;},s=>{s.data.session.access_token='';},
  s=>{s.data.session.user.id='UNIT-OTHER';},s=>{s.data.session.user.is_anonymous=true;},
  (_,w)=>{w.VSObeliskIdentity.sub='UNIT-OTHER';},(_,w)=>{w.VSObeliskIdentity.supabaseUserId='UNIT-OTHER';},
  (_,w)=>{w.VSObeliskIdentity=null;},(_,w)=>{w.VSSupabase={...w.VSSupabase};},
 ]){
  const f=probeBrowser(()=>probeHttp(),(n,w)=>{const s=probeSession(n);if(n===2)change(s,w);return s;});
  const refused=assert.rejects(f.run(),/^Error: actual-sdk-session-required$/);
  await tick(0);await tick(5000);await refused;
  assert.equal(f.calls.length,1);assert.equal(f.reads.length,2);
 }
 const f=probeBrowser((n,w)=>{if(n===1)return probeHttp();w.VSObeliskIdentity=null;return probeHttp(403,free());});
 const refused=assert.rejects(f.run(),/actual-sdk-session-required/);
 await tick(0);await tick(5000);await refused;
 assert.equal(f.calls.length,2);
});
test('other statuses, security errors, invalid replies and transport errors never retry Ask',async t=>{
 const tick=probeClock(t);
 for(const response of [
  ...[400,401,402,403,429,500,502,504].map(status=>probeHttp(status)),
  ...[null,'unknown','global_pause','cap_exceeded','auth_required','membership_unavailable','ai_request_rate_limited','rate_limited'].map(code=>probeHttp(503,{code})),
  probeHttp(503,'invalid-json'),probeHttp(503,undefined,'malformed'),probeHttp(503,undefined,'60'),
  probeHttp(503,undefined,null,'FunctionsRelayError'),probeHttp(503,undefined,null,'FunctionsFetchError'),
  {error:{name:'FunctionsFetchError',context:new TypeError('UNIT-RAW')}},{data:{code:limiterCode}},
 ]){
  const f=probeBrowser(()=>response);
  const result=await f.run();await tick(60000);
  assert.equal(f.calls.length,1);assert.equal(f.reads.length,1);
  assert.throws(()=>assertProbe(result,'MEMBER'));assert.doesNotMatch(JSON.stringify(result),/UNIT-/);
 }
 const failure=probeBrowser(()=>{throw Error('network-failed');});
 await assert.rejects(failure.run(),/network-failed/);assert.equal(failure.calls.length,1);
 const oversized=probeBrowser(()=>probeHttp(503,'x'.repeat(65537)));
 await assert.rejects(oversized.run(),/probe-response-bound/);assert.equal(oversized.calls.length,1);
});
test('paid pause and cap still require the separate Eternal check with no Ask retry',async t=>{
 probeClock(t);
 for(const code of ['global_pause','cap_exceeded']){
  let fallback=0;
  const f=probeBrowser(()=>probeHttp(503,{code}));
  const result=await f.check(Date.now()+45000,'SPARKED',()=>{
   fallback++;return {endpoint:'eternal-intelligence',status:403,code:'eternal_required',planKey:'vault_sparked'};
  });
  assert.equal(f.calls.length,1);assert.equal(fallback,1);assert.equal(result.probe.askProbeSucceeded,false);
  assert.equal(result.probe.askCode,code);assert.equal(result.probe.modelGenerationRequested,false);
 }
});
test('Ask shares the production deadline across both attempts, backoff and parsing',async t=>{
 const tick=probeClock(t),expired=probeBrowser(()=>probeHttp());
 await assert.rejects(expired.check(Date.now()),/sdk-probe-timeout/);
 assert.deepEqual(expired.reads,[]);assert.deepEqual(expired.calls,[]);
 const short=probeBrowser(()=>probeHttp());
 await assert.rejects(short.check(Date.now()+5000),/ask-limiter-unavailable/);
 assert.equal(short.calls.length,1);
 const stalled=probeBrowser(n=>n===1?probeHttp():{error:{name:'FunctionsHttpError',context:{status:403,text:()=>new Promise(()=>{})}}});
 const held=assert.rejects(stalled.check(Date.now()+6000),/sdk-probe-timeout/);
 await tick(0);await tick(5000);await tick(1000);await held;
 assert.deepEqual(stalled.calls,[100000,105000]);
 const late=probeBrowser(()=>probeHttp());
 const lateFailure=assert.rejects(late.check(Date.now()+6000),/sdk-probe-timeout/);
 await tick(0);await tick(7000);await lateFailure;
 assert.equal(late.calls.length,1);
});
test('one slow eligible attempt can complete, while a stalled request never gets an overlapping retry',async t=>{
 const tick=probeClock(t);
 const slow=probeBrowser(n=>new Promise(resolve=>setTimeout(()=>resolve(n===1?probeHttp():probeHttp(403,free())),16000)));
 const proof=slow.check(Date.now()+900000);
 await tick(0);await tick(16000);await tick(5000);await tick(16000);
 assert.equal((await proof).probe.askProbeSucceeded,true);assert.deepEqual(slow.calls,[100000,121000]);
 const stalled=probeBrowser(()=>new Promise(()=>{}));
 const refusal=assert.rejects(stalled.run(),/sdk-probe-timeout/);
 await tick(0);await tick(20000);await refusal;assert.equal(stalled.calls.length,1);
});
test('new dropdown signout is used and every cleanup dimension is required',async()=>{const seen=[],page={url:()=> 'https://website.staging.vaultsparkstudios.com/vault-member/',locator:s=>({getAttribute:async()=> 'false',click:async()=>seen.push(s)})};const context={request:{}},e={edgeProviderLogoutObserved:true,nativeLocalLogoutObserved:true,stageCookieAbsent:true,meNullObserved:true,session401Observed:true},observer={prepareLogout:async()=>seen.push("armed"),waitLogout:async()=>{},confirmLoggedOut:async()=>{},logoutEvidence:async()=>e};assert.ok((await dropdownLogout(page,observer,context)).newDropdownSignoutUsed);assert.deepEqual(seen,['.vs-account-chip','armed','.vs-account-menu [data-vs-signout]']);for(const k of Object.keys(e)){e[k]=false;await assert.rejects(()=>dropdownLogout(page,observer,context));e[k]=true;}});
test('provider href/redirect alone never proves actual account choice',()=>{assert.throws(()=>assertAccountChoice({providerOrigin:'https://obeliskgate.com',normalSigninIntent:true,explicitAccountChoiceVisible:false}),/choice-unproved/);assert.throws(()=>assertAccountChoice({providerOrigin:'https://example.invalid',normalSigninIntent:true,explicitAccountChoiceVisible:true}));assert.equal(assertAccountChoice({providerOrigin:'https://obeliskgate.com',normalSigninIntent:true,explicitAccountChoiceVisible:true}).rememberedSwitcherClaimed,false);});

test('launcher permits only a pinned fresh HEADLESS process without session/profile injection',()=>{const p=launchOptions({executablePath:'UNIT-BROWSER',sha256:'a'.repeat(64)});assert.equal(p.headless,true);assert.equal(p.executablePath,'UNIT-BROWSER');for(const k of ['args','storageState','userDataDir','channel','proxy','ignoreDefaultArgs'])assert.equal(Object.hasOwn(p,k),false);assert.throws(()=>launchOptions({executablePath:'UNIT-BROWSER'}));});
test('manual passkey is explicit, fixed headed isolation; default remains headless TOTP',()=>{
 assert.equal(ceremonyMode(), 'headless-totp');assert.equal(ceremonyMode('existing-authorized-actor'),'headless-totp');assert.equal(ceremonyMode(MANUAL_PASSKEY_READINESS),'headed-manual-passkey');
 const pin={executablePath:'UNIT-BROWSER',sha256:'a'.repeat(64)},headed=manualPasskeyLaunchOptions(pin,MANUAL_PASSKEY_READINESS);
 assert.equal(headed.headless,false);assert.deepEqual({...headed,headless:true},launchOptions(pin));
 for(const k of ['args','storageState','userDataDir','channel','proxy','ignoreDefaultArgs','connectOverCDP'])assert.equal(Object.hasOwn(headed,k),false);
 for(const x of [null,false,'manual','existing-authorized-actor','headless-totp'])assert.throws(()=>manualPasskeyLaunchOptions(pin,x),/opt-in-required/);
 for(const x of [null,false,'manual','headed',{}])assert.throws(()=>ceremonyMode(x),/explicit-actor-readiness/);
});
test('manual wait observes real-provider UI and waits600s for owned observer; never clicks, fills or reads input',async()=>{
 const ret='https://obeliskgate.com/auth/authorize/complete?req=UNIT-request-123',url='https://obeliskgate.com/auth?screen=signin&return='+encodeURIComponent(ret),calls=[];
 const page={url:()=>url,waitForURL:async(fn,opts)=>{assert.equal(fn(new URL(url)),true);assert.equal(opts.waitUntil,'domcontentloaded');},locator:selector=>{assert.ok(selector.includes('login-discoverable'));return{count:async()=>1,nth:()=>({isVisible:async()=>true})};}},observer={waitIdentity:async ms=>calls.push(ms)};
 await waitForManualPasskey(page,observer,'member','initial');assert.deepEqual(calls,[600000]);assert.equal(MANUAL_PASSKEY_TIMEOUT_MS,600000);
 await assert.rejects(()=>waitForManualPasskey({...page,url:()=>url.replace('obeliskgate.com/auth?','evil.invalid/auth?')},observer,'member','initial'),/provider-origin/);
 await assert.rejects(()=>waitForManualPasskey({...page,locator:()=>({count:async()=>0})},observer,'member','initial'),/provider-ui-required/);
 await assert.rejects(()=>waitForManualPasskey(page,observer,'signup','initial'),/manual-passkey-phase/);
 await assert.rejects(()=>waitForManualPasskey(page,{waitIdentity:async()=>{throw Error('unit-real-ceremony-did-not-complete');}},'investor','account-choice'),/did-not-complete/);
});
test('manual TOTP is explicitly headed with the same pinned isolation as manual passkey',()=>{
 const pin={executablePath:'UNIT-BROWSER',sha256:'a'.repeat(64)};
 assert.equal(ceremonyMode(MANUAL_TOTP_READINESS),'headed-manual-totp');
 assert.deepEqual(manualSigninLaunchOptions(pin,MANUAL_TOTP_READINESS),manualPasskeyLaunchOptions(pin,MANUAL_PASSKEY_READINESS));
 assert.throws(()=>manualPasskeyLaunchOptions(pin,MANUAL_TOTP_READINESS),/manual-passkey-opt-in-required/);
 for(const mode of [undefined,null,'existing-authorized-actor','headed-manual-totp'])assert.throws(()=>manualSigninLaunchOptions(pin,mode),/manual-signin-opt-in-required/);
});

function manualTotpPage(options={}){
 const issuer='https://obeliskgate.com';
 const binding=issuer+'/auth/authorize/complete?req=UNIT-request-123';
 const signIn=issuer+'/auth?screen=signin&return='+encodeURIComponent(binding);
 const totp=issuer+'/auth/totp-signin?return='+encodeURIComponent(binding);
 const continueUrl=options.continuePath?issuer+options.continuePath+'?client_id=UNIT':null;
 const switchLabel='Not you? Sign in with a different account';
 let current=options.url??continueUrl??signIn, pending=null,expanded=false;
 const actions=[];
 const visible=async opts=>assert.equal(opts.state,'visible');
 const page={
  url:()=>current,
  waitForURL:async (accept,opts)=>{
   if(opts.timeout!==15000)assert.equal(opts.waitUntil,'domcontentloaded');
   if(accept(new URL(current)))return;
   if(options.url||current===continueUrl)throw Error('fixture-untrusted-url');
   await new Promise(resolve=>{pending={accept,resolve};});
  },
  waitForFunction:async()=>{},waitForLoadState:async()=>{},
  evaluate:async fn=>{
   if(current!==continueUrl)return null;
   assert.equal(fn,providerSwitchDom);
   const href=options.changedSwitchReturn?signIn.replace('UNIT-request-123','UNIT-request-other'):signIn;
   return {label:switchLabel,href,completionAction:binding};
  },
  getByRole:(role,{name,exact})=>({click:async()=>{
   assert.equal(current,continueUrl);assert.equal(role,'link');assert.equal(name,switchLabel);assert.equal(exact,true);
   actions.push('choose-another-account');current=signIn;
  }}),
  locator:selector=>{
   if(selector==='[data-user], [data-action="goto-totp"]')return {first:()=>({waitFor:async opts=>assert.equal(opts.state,'attached')})};
   if(selector==='details.obx-more-methods')return {count:async()=>1,getAttribute:async()=>expanded?'':null,locator:s=>({click:async()=>{assert.equal(s,'summary');actions.push('open-methods');expanded=true;}})};
   if(selector==='[data-action="goto-totp"]')return {count:async()=>1,waitFor:visible,click:async()=>{
    assert.equal(expanded,true);actions.push('open-provider-totp');current=options.changedReturn?totp.replace('UNIT-request-123','UNIT-request-other'):totp;
    assert.ok(pending?.accept(new URL(current)));pending.resolve();
   }};
   assert.ok(['[data-user]','[data-totp]','[data-action="totp-signin"]'].includes(selector));
   return {waitFor:visible,isEditable:async()=>options.readOnly!==selector,isEnabled:async()=>options.disabled!==selector,
    fill:()=>{throw Error('manual harness must never fill a field');},click:()=>{throw Error('manual harness must never submit the form');}};
  },
 };
 return {page,actions,totp};
}

test('manual TOTP opens only the issuer form and keeps the same single return request',async()=>{
 const entry=manualTotpPage();assert.equal(await openManualTotpSignin(entry.page),entry.totp);assert.deepEqual(entry.actions,['open-methods','open-provider-totp']);
 await openManualTotpSignin(entry.page);assert.deepEqual(entry.actions,['open-methods','open-provider-totp']);
 for(const options of [{changedReturn:true},{readOnly:'[data-user]'},{readOnly:'[data-totp]'},{disabled:'[data-action="totp-signin"]'},
  {url:entry.totp+'&return=duplicate'},{url:entry.totp.replace('https://obeliskgate.com','https://foreign.invalid')},{url:entry.totp.replace('/auth/totp-signin','/auth?screen=signup&x=')}]){
  await assert.rejects(()=>openManualTotpSignin(manualTotpPage(options).page));
 }
});

test('manual TOTP follows the real provider Continue document through bound account switching',async()=>{
 for(const continuePath of ['/authorize','/auth/authorize']){
  const entry=manualTotpPage({continuePath});
  assert.equal(await openManualTotpSignin(entry.page),entry.totp);
  assert.deepEqual(entry.actions,['choose-another-account','open-methods','open-provider-totp']);
 }
 const changed=manualTotpPage({continuePath:'/auth/authorize',changedSwitchReturn:true});
 await assert.rejects(()=>openManualTotpSignin(changed.page),/provider-switch-return-drift/);
 const wrong=manualTotpPage({continuePath:'/auth/authorize/complete'});
 await assert.rejects(()=>openManualTotpSignin(wrong.page),/fixture-untrusted-url/);
 assert.deepEqual(changed.actions,[]);assert.deepEqual(wrong.actions,[]);
});

test('manual TOTP requires the exact bound main-frame POST response and real identity concurrently',async()=>{
 const {page,actions,totp}=manualTotpPage();
 const endpoint='https://obeliskgate.com/auth/totp/signin';
 let mainDocument=totp;
 const mainFrame={url:()=>mainDocument};
 const request=(url=endpoint,method='POST',frame=()=>mainFrame)=>({url:()=>url,method:()=>method,frame,postData:()=>{throw Error('private body must stay in browser');}});
 const response=(req,status=200,url=req.url())=>({url:()=>url,status:()=>status,request:()=>req,body:()=>{throw Error('private response must stay in browser');}});
 let requestListener,accept,completeHttp,completeIdentity;
 page.mainFrame=()=>mainFrame;
 page.on=(name,cb)=>{assert.equal(name,'request');assert.equal(requestListener,undefined);requestListener=cb;};
 page.off=(name,cb)=>{assert.equal(name,'request');assert.equal(requestListener,cb);requestListener=undefined;};
 page.waitForResponse=(predicate,options)=>{
  assert.equal(options.timeout,600000);assert.deepEqual(actions,['open-methods','open-provider-totp']);assert.ok(requestListener);
  accept=predicate;
  return new Promise(resolve=>{completeHttp=resolve;});
 };
 let identityStarted;
 const armed=new Promise(resolve=>{identityStarted=resolve;});
 const observer={waitIdentity:ms=>{assert.equal(ms,600000);assert.ok(accept);identityStarted();return new Promise(resolve=>{completeIdentity=resolve;});}};
 let done=false;
 const pending=waitForManualTotp(page,observer,'member','initial').then(()=>{done=true;});
 await armed;
 for(const other of [request(endpoint.replace('obeliskgate.com','foreign.invalid')),request(endpoint+'/other'),request(endpoint+'?extra=1'),request(endpoint,'GET'),request(endpoint,'POST',()=>({url:()=>totp})),request(endpoint,'POST',()=>{throw Error('worker has no frame');})]){
  requestListener(other);assert.equal(accept(response(other)),false);
 }
 mainDocument=totp.replace('UNIT-request-123','UNIT-request-other');
 const differentDocument=request();requestListener(differentDocument);
 mainDocument=totp;
 assert.equal(accept(response(differentDocument)),false);
 const manualRequest=request();requestListener(manualRequest);
 assert.equal(accept(response(request())),false);
 assert.equal(accept(response(manualRequest,401)),false);
 assert.equal(accept(response(manualRequest,200,endpoint+'?extra=1')),false);
 mainDocument='https://website.staging.vaultsparkstudios.com/vault-member/';
 const valid=response(manualRequest);
 assert.equal(accept(valid),true);
 completeIdentity();await Promise.resolve();assert.equal(done,false);
 completeHttp(valid);await pending;assert.equal(done,true);assert.equal(requestListener,undefined);
 await assert.rejects(()=>waitForManualTotp(page,{waitIdentity:async()=>{throw Error('unit-identity-held');}},'member','account-choice'),/unit-identity-held/);
 assert.equal(requestListener,undefined);
 await assert.rejects(()=>waitForManualTotp(page,observer,'member','setup'),/manual-totp-phase/);
});
test('manual enum cannot accept caller Page, launch options or fabricated installation capability',async()=>{
 await assert.rejects(()=>executeCurrentStageNativePair({installationCapability:{},channel:'chrome',actorReadiness:MANUAL_PASSKEY_READINESS,page:{}}),/factory-input-fields/);
 await assert.rejects(()=>executeCurrentStageNativePair({installationCapability:{},channel:'chrome',actorReadiness:'manual'}),/explicit-actor-readiness/);
 // Host isolation: a guarded Windows host injects the window-hide shim through NODE_OPTIONS, which the
 // factory's runtime-override guard (correctly) refuses before reaching the capability check under test.
 const argv=[...process.execArgv],nodeOptions=process.env.NODE_OPTIONS;process.execArgv.length=0;delete process.env.NODE_OPTIONS;try{await assert.rejects(()=>executeCurrentStageNativePair({installationCapability:{},channel:'chrome',actorReadiness:MANUAL_PASSKEY_READINESS}),/source-admitted-one-use-installation-capability/);}finally{process.execArgv.push(...argv);if(nodeOptions!==undefined)process.env.NODE_OPTIONS=nodeOptions;}
});
test('manual chooser requires actual editable provider identifier AND visible passkey, never link or email alone',()=>{
 const b={providerOrigin:'https://obeliskgate.com',normalSigninIntent:true,explicitAccountChoiceVisible:true,editableProviderIdentifier:true,visiblePasskeyChoice:true};assert.equal(assertAccountChoice(b,'headed-manual-passkey').accountChoiceObserved,true);
 for(const k of ['editableProviderIdentifier','visiblePasskeyChoice','explicitAccountChoiceVisible'])assert.throws(()=>assertAccountChoice({...b,[k]:false},'headed-manual-passkey'));
});
test('manual TOTP account choice requires visible TOTP form and editable provider identifier',()=>{
 const observed={providerOrigin:'https://obeliskgate.com',normalSigninIntent:true,explicitAccountChoiceVisible:true,editableProviderIdentifier:true,visibleTotpChoice:true,visiblePasskeyChoice:false};
 assert.equal(assertAccountChoice(observed,'headed-manual-totp').accountChoiceObserved,true);
 for(const patch of [{visibleTotpChoice:false,visiblePasskeyChoice:true},{editableProviderIdentifier:false},{explicitAccountChoiceVisible:false}])assert.throws(()=>assertAccountChoice({...observed,...patch},'headed-manual-totp'));
 assert.throws(()=>assertAccountChoice(observed,'headed-manual-passkey'),/manual-passkey-account-choice-unproved/);
 assert.equal(assertAccountChoice({...observed,visibleTotpChoice:false},'headless-totp').accountChoiceObserved,true);
});
test('manual TOTP chooser DOM requires visible code input and enabled method without exporting inputs',()=>{
 const prior={document:globalThis.document,location:globalThis.location,getComputedStyle:globalThis.getComputedStyle};
 try{
  const visibleNode=()=>({getClientRects:()=>[{}]});
  const account={...visibleNode(),value:'UNIT-account'},code={...visibleNode(),value:'UNIT-code'},submit=visibleNode();
  globalThis.location={origin:'https://obeliskgate.com'};
  globalThis.getComputedStyle=()=>({display:'block',visibility:'visible'});
  const nodes={'[data-user]':account,'[data-totp]':code,'[data-action="totp-signin"]':submit};
  globalThis.document={querySelector:selector=>nodes[selector]??null,querySelectorAll:selector=>selector.includes('[data-action="totp-signin"]')?[submit]:[]};
  const observed=()=>({...providerChoiceDom(),normalSigninIntent:true});
  assert.equal(assertAccountChoice(observed(),'headed-manual-totp').accountChoiceObserved,true);
  assert.ok(!JSON.stringify(observed()).includes('UNIT-'));
  for(const [node,key] of [[account,'readOnly'],[code,'disabled'],[submit,'hidden']]){
   node[key]=true;assert.throws(()=>assertAccountChoice(observed(),'headed-manual-totp'));node[key]=false;
  }
 }finally{for(const[k,v]of Object.entries(prior))if(v===undefined)delete globalThis[k];else globalThis[k]=v;}
});
test('actual provider DOM admits expanded username+passkey, refuses hidden/disabled passkey as manual choice',()=>{
 const prior={document:globalThis.document,location:globalThis.location,getComputedStyle:globalThis.getComputedStyle};
 try{const field={disabled:false,readOnly:false,hidden:false,getClientRects:()=>[{}]},button={disabled:false,readOnly:false,hidden:false,getClientRects:()=>[{}],getAttribute:()=>null};
  globalThis.location={origin:'https://obeliskgate.com'};globalThis.getComputedStyle=()=>({display:'block',visibility:'visible'});globalThis.document={querySelector:s=>s==='[data-user]'?field:null,querySelectorAll:s=>s.includes('[data-action=')?[button]:[]};
  let d=providerChoiceDom();assert.equal(d.editableProviderIdentifier,true);assert.equal(d.visiblePasskeyChoice,true);assertAccountChoice({...d,normalSigninIntent:true},'headed-manual-passkey');
  for(const patch of [{hidden:true},{disabled:true},{getAttribute:()=> 'true'}]){Object.assign(button,patch);d=providerChoiceDom();assert.equal(d.visiblePasskeyChoice,false);assert.throws(()=>assertAccountChoice({...d,normalSigninIntent:true},'headed-manual-passkey'));Object.assign(button,{hidden:false,disabled:false,getAttribute:()=>null});}
  field.hidden=true;d=providerChoiceDom();assert.equal(d.editableProviderIdentifier,false);
 }finally{for(const[k,v]of Object.entries(prior))if(v===undefined)delete globalThis[k];else globalThis[k]=v;}
});
test('provider return is exact issuer-owned completion with one request binding',()=>{const ret='https://obeliskgate.com/auth/authorize/complete?req=UNIT-request-123';const u='https://obeliskgate.com/auth/totp-signin?return='+encodeURIComponent(ret);assert.equal(providerReturnBinding(u),ret);for(const bad of [u.replace('https://obeliskgate.com/auth/totp','https://evil.invalid/auth/totp'),u.replace('/auth/totp-signin','/account'),u.replace(encodeURIComponent(ret),encodeURIComponent('https://evil.invalid/auth/authorize/complete?req=UNIT-request-123')),u.replace(encodeURIComponent(ret),encodeURIComponent(ret+'&other=1')),'https://obeliskgate.com/auth/totp-signin'])assert.throws(()=>providerReturnBinding(bad));});
test('one-use input grammar has no token/session/email-link/identity provisioning field',()=>{assert.ok(validateTotpEnvelope({accountName:'UNIT-existing',code:'000000'}));for(const x of [{accountName:'UNIT',code:'12345'},{accountName:'UNIT',code:'000000',token:'UNIT'},{emailLink:'https://obeliskgate.com/'},{accountName:'UNIT',code:123456}])assert.throws(()=>validateTotpEnvelope(x));});
test('protected pipe consumes exactly one bounded code message and refuses echoing TTY',async()=>{const pipe=new PassThrough();const p=readOneTimeTotp(pipe);pipe.write(JSON.stringify({accountName:'UNIT-existing',code:'000000'})+'\n');const value=await p;assert.equal(value.accountName,'UNIT-existing');value.accountName='';value.code='';const tty=new PassThrough();tty.isTTY=true;await assert.rejects(()=>readOneTimeTotp(tty),/protected-pipe/);});
test('concurrent, multi-message and oversized code channels refuse without raw error leakage',async()=>{const first=new PassThrough(),waiting=readOneTimeTotp(first);await assert.rejects(()=>readOneTimeTotp(new PassThrough()),/protected-pipe/);first.end();await assert.rejects(waiting,/channel-closed/);for(const data of ['x'.repeat(2049),JSON.stringify({accountName:'UNIT',code:'000000'})+'\n'+JSON.stringify({accountName:'UNIT',code:'111111'})+'\n']){const s=new PassThrough(),p=readOneTimeTotp(s);s.write(data);await assert.rejects(p,e=>e.message.startsWith('current-stage-native:')&&!e.message.includes('111111'));}});
test('actual continue-page switch URLs retain the same provider-owned request',()=>{const ret='https://obeliskgate.com/auth/authorize/complete?req=UNIT-request-123',signin='/auth?screen=signin&return='+encodeURIComponent(ret);for(const href of [signin,signin+'&switch=1',signin+'&project=Website'])assert.equal(validateProviderSwitch('https://obeliskgate.com/authorize?client_id=UNIT',href,ret).binding,ret);for(const href of ['https://evil.invalid'+signin,'/auth?screen=signup&return='+encodeURIComponent(ret),signin.replace('UNIT-request-123','UNIT-request-OTHER'),signin+'&token=UNIT','/auth/signout'])assert.throws(()=>validateProviderSwitch('https://obeliskgate.com/authorize',href,ret));});
test('both actual provider continuation labels are clicked; a continue link alone is not account-choice proof',async()=>{const prior={document:globalThis.document,location:globalThis.location,getComputedStyle:globalThis.getComputedStyle};try{const ret='https://obeliskgate.com/auth/authorize/complete?req=UNIT-request-123',href='/auth?screen=signin&return='+encodeURIComponent(ret);for(const label of ['Use a different account','Not you? Sign in with a different account']){const a={textContent:label,hidden:false,getClientRects:()=>[{}],getAttribute:()=>href};globalThis.location={origin:'https://obeliskgate.com'};globalThis.getComputedStyle=()=>({display:'block',visibility:'visible'});globalThis.document={querySelector:()=>null,querySelectorAll:s=>s==='a[href]'?[a]:s==='form[action]'?[{action:ret}]:[]};assert.equal(providerSwitchDom().label,label);assert.equal(providerChoiceDom().explicitAccountChoiceVisible,false);let url='https://obeliskgate.com/authorize?client_id=UNIT',clicked=false;const page={url:()=>url,evaluate:async fn=>fn(),getByRole:(_role,opts)=>({click:async()=>{assert.equal(opts.name,label);clicked=true;url=new URL(href,'https://obeliskgate.com').href;}}),waitForURL:async fn=>assert.equal(fn(new URL(url)),true)};assert.equal((await followProviderAccountSwitch(page)).switched,true);assert.equal(clicked,true);}}finally{for(const[k,v]of Object.entries(prior))if(v===undefined)delete globalThis[k];else globalThis[k]=v;}});
test('email method is explicit and requires authorized existing verified email',()=>{assert.equal(validateMethodEnvelope({method:'email'}).method,'email');assert.throws(()=>validateMethodEnvelope({method:'device'}));assert.ok(validateEmailEnvelope({email:'unit@example.invalid',existingVerifiedEmail:true,sendAuthorized:true}));for(const v of [{email:'unit@example.invalid',existingVerifiedEmail:true,sendAuthorized:false},{email:'unit@example.invalid',existingVerifiedEmail:false,sendAuthorized:true},{email:'unit@example.invalid',existingVerifiedEmail:true,sendAuthorized:true,token:'UNIT'}])assert.throws(()=>validateEmailEnvelope(v));});
test('magic link is exact issuer path and same original request/project; no arbitrary link/session accepted',()=>{const ret='https://obeliskgate.com/auth/authorize/complete?req=UNIT-request-123',link='https://obeliskgate.com/auth/magic?token='+'a'.repeat(43)+'&return='+encodeURIComponent(ret)+'&project=Website';assert.equal(validateMagicLink(link,ret,'Website'),link);for(const bad of [link.replace('https://obeliskgate.com','https://evil.invalid'),link.replace('/auth/magic','/auth/signin'),link+'&token='+'b'.repeat(43),link+'&obelisk_session=UNIT',link.replace('UNIT-request-123','UNIT-request-OTHER')])assert.throws(()=>validateMagicLink(bad,ret,'Website'));assert.throws(()=>validateMagicLink(link,ret,'Other'));});
test('actual provider data-user/TOTP control pair proves editable choice without exporting the identifier',()=>{const prior={document:globalThis.document,location:globalThis.location,getComputedStyle:globalThis.getComputedStyle};try{const input={value:'UNIT-existing-user',getClientRects:()=>[{}]},button={getClientRects:()=>[{}]};globalThis.location={origin:'https://obeliskgate.com'};globalThis.getComputedStyle=()=>({display:'block',visibility:'visible'});globalThis.document={querySelector:s=>s==='[data-user]'?input:null,querySelectorAll:s=>s.includes('[data-action=')?[button]:[]};const r=providerChoiceDom();assert.equal(r.explicitAccountChoiceVisible,true);assert.equal(r.kind,'editable-provider-identifier');assert.equal(JSON.stringify(r).includes(input.value),false);input.readOnly=true;assert.equal(providerChoiceDom().explicitAccountChoiceVisible,false);}finally{for(const[k,v]of Object.entries(prior))if(v===undefined)delete globalThis[k];else globalThis[k]=v;}});
test('account identity is correlated to actual SDK own username even when TOTP account has no email',async()=>{const prior={document:globalThis.document,location:globalThis.location,getComputedStyle:globalThis.getComputedStyle,window:globalThis.window};try{let displayed='UNIT-own-user',guestVisible=false;const node=text=>({textContent:text,getClientRects:()=>[{}]});const badge=node('MEMBER'),menu={getClientRects:()=>[{}],querySelector:s=>s==='.vs-account-menu__name'?node(displayed):s==='.vs-account-menu__email'?null:node('Sign out'),querySelectorAll:()=>[{textContent:'Use another Obelisk account',href:'https://website.staging.vaultsparkstudios.com/login?intent=signin&return=%2Fvault-member%2F'}]},chip={getClientRects:()=>[{}],querySelector:()=>badge};globalThis.location={origin:'https://website.staging.vaultsparkstudios.com'};globalThis.getComputedStyle=()=>({display:'block',visibility:'visible'});globalThis.window={VSSupabase:{auth:{getSession:async()=>({data:{session:{access_token:'UNIT-only',user:{id:'UNIT-ID'}}}})},from:t=>{assert.equal(t,'vault_members');return{select:()=>({eq:(k,id)=>{assert.equal(k,'id');assert.equal(id,'UNIT-ID');return{maybeSingle:async()=>({data:{username:'UNIT-own-user'},error:null})};}})};}}};globalThis.document={querySelector:s=>s==='.vs-account-chip'?chip:menu,querySelectorAll:()=>guestVisible?[node('Create your free account')]:[]};assert.equal((await controlsDom()).identityMatches,true);displayed='UNIT-foreign-user';assert.equal((await controlsDom()).identityMatches,false);displayed='UNIT-own-user';guestVisible=true;assert.equal((await controlsDom()).guestControlsVisible,true);}finally{for(const[k,v]of Object.entries(prior))if(v===undefined)delete globalThis[k];else globalThis[k]=v;}});
test('paused Ask remains unavailable while a separate exact Eternal probe proves paid SDK recognition',()=>{const ask={status:503,code:'cap_exceeded'};const sparked={endpoint:'eternal-intelligence',status:403,code:'eternal_required',planKey:'vault_sparked'};const a=assertBackendRecognition(ask,sparked,'SPARKED');assert.equal(a.authenticatedBackendObserved,true);assert.equal(a.askProbeSucceeded,false);assert.equal(a.askAvailability,'paused-unavailable');assert.equal(a.proofSource,'eternal-intelligence-source-bound-auth-gated-denial');const pro={endpoint:'eternal-intelligence',status:200,ok:true,probe:true,access:{authenticated:true,planKey:'vault_sparked_pro',isPro:true}};const b=assertBackendRecognition({status:503,code:'global_pause'},pro,'ETERNAL');assert.equal(b.proofSource,'eternal-intelligence-no-inference-probe');assert.equal(b.modelGenerationRequested,false);});
test('Eternal fallback refuses anonymous, unknown, generic503, lookup failure, nonprobe and mismatched tiers',()=>{const ask={status:503,code:'cap_exceeded'},e={endpoint:'eternal-intelligence',status:403,code:'eternal_required',planKey:'vault_sparked'};for(const value of [{...e,status:401,code:'auth_required'},{...e,status:503,code:'membership_unavailable'},{...e,planKey:'free'},{...e,code:'unknown'},{...e,endpoint:'other'}])assert.throws(()=>assertBackendRecognition(ask,value,'SPARKED'));assert.throws(()=>assertBackendRecognition({status:503,code:'unknown'},e,'SPARKED'));assert.throws(()=>assertBackendRecognition(ask,e,'MEMBER'));const pro={endpoint:'eternal-intelligence',status:200,ok:true,probe:false,access:{authenticated:true,planKey:'vault_sparked_pro',isPro:true}};assert.throws(()=>assertBackendRecognition(ask,pro,'ETERNAL'));assert.throws(()=>assertBackendRecognition(ask,e,'ETERNAL'));assert.equal(assertBackendRecognition(free(),null,'MEMBER').proofSource,'ask-ignis-no-inference-probe');});
test('separate Eternal request uses only real SDK session and fixed no-inference body',async()=>{const prior=globalThis.window;let args;globalThis.window={VSSupabase:{auth:{getSession:async()=>({data:{session:{access_token:'UNIT-only',user:{id:'UNIT-ID'}}}})},functions:{invoke:async(...a)=>(args=a,{data:null,error:{context:{status:403,text:async()=>JSON.stringify({code:'eternal_required',planKey:'vault_sparked'})}}})}}};try{const r=await eternalProbeDom();assert.deepEqual(args,['eternal-intelligence',{body:{probe:true}}]);assert.equal(r.endpoint,'eternal-intelligence');assert.equal(r.planKey,'vault_sparked');assert.equal(Object.hasOwn(r,'authenticated'),false);assert.ok(!JSON.stringify(r).includes('UNIT-only'));}finally{globalThis.window=prior;}});
test('source-bound Eternal denial follows authenticated lookup and both actual probes precede inference',()=>{const e=fs.readFileSync('supabase/functions/eternal-intelligence/index.ts','utf8'),auth=e.indexOf('if (!access.authenticated)'),denial=e.indexOf("code: 'eternal_required'"),probe=e.indexOf('if (probe)'),model=e.indexOf('const modeled = await buildModelDispatch');assert.ok(auth>=0&&auth<denial&&denial<probe&&probe<model);const ask=fs.readFileSync('supabase/functions/ask-ignis/index.ts','utf8');assert.ok(ask.indexOf('if (await isCapBreached')<ask.indexOf('if (body.probe === true)'));});


test('normal signin selects each fixed visible primary ID despite the real hidden-first member link',async()=>{
 // Execute the exact private entry helper against synthetic locator fixtures;
 // this is selector/URL regression coverage, never authentication acceptance.
 const source=fs.readFileSync('scripts/lib/current-stage-native-factory.mjs','utf8');
 const body=source.match(/async function clickOrdinarySignin\(page,audience,site\)\{([\s\S]*?)\n\}/)?.[1];assert.ok(body);assert.match(source,/await clickOrdinarySignin\(page,audience,site\)/);
 const invoke=new(Object.getPrototypeOf(async function(){}).constructor)('page','audience','site','need',body),site={stage:'https://website.staging.vaultsparkstudios.com'},need=(v,c)=>{if(!v)throw Error(c);};
 for(const [audience,file,id]of [['member','vault-member/index.html','obelisk-sign-in'],['investor','investor-portal/login/index.html','investorObeliskSignIn']]){
  const html=fs.readFileSync(file,'utf8'),anchors=[...html.matchAll(/<a\b([^>]*)>/g)].map(m=>({id:m[1].match(/\bid="([^"]*)"/)?.[1],href:m[1].match(/\bhref="([^"]*)"/)?.[1]?.replaceAll('&amp;','&')})),primary=anchors.find(a=>a.id===id);assert.ok(primary);
  const matching=anchors.filter(a=>a.href?.startsWith('/login?intent=signin'));
  if(audience==='member'){assert.ok(matching.length>=2);assert.notEqual(matching[0].id,id);assert.ok(html.includes('<section id="account-data-state"'));}
  const seen=[];const page={locator:selector=>{assert.equal(selector,'#'+id);return{waitFor:async options=>{assert.deepEqual(options,{state:'visible',timeout:20000});seen.push('visible');},getAttribute:async name=>{assert.equal(name,'href');return primary.href;},click:async(...args)=>{assert.deepEqual(args,[]);assert.deepEqual(seen,['visible']);seen.push('primary-click');}};}};
  await invoke(page,audience,site,need);assert.deepEqual(seen,['visible','primary-click']);
 }
});
test('normal signin refuses hidden or missing primary and foreign/wrong-intent/return href without fallback',async()=>{
 const source=fs.readFileSync('scripts/lib/current-stage-native-factory.mjs','utf8'),body=source.match(/async function clickOrdinarySignin\(page,audience,site\)\{([\s\S]*?)\n\}/)[1],invoke=new(Object.getPrototypeOf(async function(){}).constructor)('page','audience','site','need',body),site={stage:'https://website.staging.vaultsparkstudios.com'},need=(v,c)=>{if(!v)throw Error(c);};
 for(const audience of ['member','investor']){
  for(const href of ['https://evil.invalid/login?intent=signin&return=/vault-member/','/login?intent=signup&return=/vault-member/','/other?intent=signin&return=/vault-member/','/login?intent=signin&return=/wrong/']){let clicks=0;const page={locator:()=>({waitFor:async()=>{},getAttribute:async()=>href,click:async()=>{clicks++;}})};await assert.rejects(()=>invoke(page,audience,site,need),/ordinary-signin-entry/);assert.equal(clicks,0);}
  let clicks=0,hrefReads=0;const page={locator:selector=>{assert.equal(selector,audience==='member'?'#obelisk-sign-in':'#investorObeliskSignIn');return{waitFor:async()=>{throw Error('primary-hidden-or-absent');},getAttribute:async()=>{hrefReads++;},click:async()=>{clicks++;}};}};await assert.rejects(()=>invoke(page,audience,site,need),/primary-hidden-or-absent/);assert.equal(clicks,0);assert.equal(hrefReads,0);
 }
 await assert.rejects(()=>invoke({locator:()=>{throw Error('must-not-select');}},'unknown',site,need),/ordinary-signin-audience/);
});
