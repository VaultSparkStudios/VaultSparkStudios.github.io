// Synthetic production-only fixtures; no actual provider/browser or proof.
import test from 'node:test';import assert from 'node:assert/strict';
import {TARGET,PRODUCTION_TARGET,plan,eligibleInvestor,attachProductionObserver,memberDom,investorDom,nativeBridgeDom,publishedBodyDom,adminDom,publishedEmptyDom} from '../scripts/lib/current-stage-native-observer.mjs';
import {CURRENT_PRODUCTION_SCOPE,validateCurrentProductionDescriptorShape} from '../scripts/lib/current-stage-native-contract.mjs';
import {REQUIRED_SOURCE_FILES,PRODUCTION_BRACKET_KEYS,assertProductionBracket,consumeCurrentProductionPair,assertAuthenticatedAdminResponse,readFreshAdminDocument} from '../scripts/lib/current-stage-native-factory.mjs';
import {compiledPostflightBase,currentVerificationFromPair,executeCurrentProductionNativePostflight,consumeCurrentProductionNativePostflight,CURRENT_PRODUCTION_OUTPUTS} from '../scripts/lib/current-stage-native-production.mjs';
import {validateCurrentProductionResult} from '../scripts/lib/isolated-staging-evidence.mjs';
import {productionDropdownLogout} from '../scripts/lib/current-stage-native-controls.mjs';
import {createHash} from 'node:crypto';import {execFileSync} from 'node:child_process';
const ID='11111111-1111-4111-8111-111111111111',OTHER='22222222-2222-4222-8222-222222222222',SUB='private-synthetic-provider-sub',STATE='s'.repeat(43),TOKEN='e30.'+Buffer.from(JSON.stringify({sub:ID})).toString('base64url')+'.private-synthetic-signature';
function productionFixture({emptyMember=false,badState=false,wrongActor=false,audience="member",wrongBody=false,hiddenBody=false,pairCapability=null,subject=SUB,adminRpc=false,canonicalAdmin=false,clientAdminOnly=false,rosterCount=0,emptyPublished=false,adminDomBad=false}={}){
 const TARGET=PRODUCTION_TARGET;
 const frame={},handlers=new Map();let memberName='PrivateFixtureHandle';
 const page={locator:()=>({filter(){return this;},first(){return this;},getAttribute:async()=> 'fixture-update',locator:()=>({click:async()=>{},waitFor:async()=>{if(hiddenBody)throw Error('hidden-body');}})}),mainFrame:()=>frame,on:(n,f)=>handlers.set(n,f),off:n=>handlers.delete(n),evaluate:async(fn,arg)=>{const before={document:globalThis.document,getComputedStyle:globalThis.getComputedStyle,window:globalThis.window};const b={innerHTML:wrongBody?'<p>Wrong nonempty body</p>':'<p>Published fixture body</p>',innerText:'Visible fixture text',hidden:hiddenBody,closest:()=>hiddenBody?{}:null,getClientRects:()=>hiddenBody?[]:[{}],style:{display:'block',visibility:'visible'}};globalThis.window={VSSupabase:{auth:{getSession:async()=>({data:{session:{access_token:TOKEN,user:{id:ID}}}})}},VSAuthReady:Promise.resolve({authenticated:true}),VSCompatibilitySession:{access_token:TOKEN,refresh_token:'private-synthetic-refresh',user:{id:ID}},VSObeliskIdentity:{supabaseUserId:ID,sub:subject},VSInvestorProfile:{status:'active',tier:'lead',is_admin:adminRpc||canonicalAdmin||clientAdminOnly}};globalThis.document={querySelectorAll:s=>s==='#rosterTable tbody tr'?Array.from({length:rosterCount},()=>({})): [{getAttribute:()=> 'fixture-update',querySelector:()=>b}],createElement:()=>({innerHTML:''}),querySelector:s=>s==='.inv-header h1'?{textContent:'Investor Admin',style:{display:adminDomBad?'none':'block'},getClientRects:()=>adminDomBad?[]:[{}]}:s==='#rosterTable'?{style:{display:'block'},getClientRects:()=>[{}],querySelector:()=>rosterCount===0?{textContent:'No investors added yet.'}:null}:s==='#updatesList .inv-empty p'?{style:{display:'block'},getClientRects:()=>emptyPublished?[{}]:[],textContent:'No published updates match this category.'}:s==='#investor-main'?{style:{display:'block'},getClientRects:()=>[{}]}:s==='#dashboard-view'?{style:{display:'block'}}:s==='#auth-view'?{style:{display:'none'}}:s==='#profile-username'?{textContent:memberName}:null};globalThis.getComputedStyle=e=>e.style;try{return await fn(arg);}finally{for(const[k,v]of Object.entries(before))if(v===undefined)delete globalThis[k];else globalThis[k]=v;}}};
 const observer=attachProductionObserver(page,plan(audience,'signin'),pairCapability);
 const response=(url,status,b={},headers={},method='GET',bearer=null,requestShape={})=>{const result={url:()=>url,status:()=>status,frame:()=>requestShape.frame||frame,headerValue:async n=>headers[n.toLowerCase()]||null,headers:()=>headers,headersArray:async()=>Object.entries(headers).map(([name,value])=>({name,value})),body:async()=>Buffer.from(JSON.stringify(b)),request:()=>({url:()=>url,frame:()=>requestShape.frame||frame,method:()=>method,isNavigationRequest:()=>requestShape.navigation??['/login','/login/','/auth/callback','/auth/callback/'].includes(new URL(url).pathname),resourceType:()=>requestShape.resourceType??(['/login','/login/','/auth/callback','/auth/callback/'].includes(new URL(url).pathname)?'document':'fetch'),headerValue:async n=>n==='authorization'&&bearer?'Bearer '+bearer:null})};const request=result.request();result.request=()=>request;return result;};
 function begin(r){handlers.get('request')(r.request());}
 async function emit(r){begin(r);handlers.get('response')(r);await observer.drain();}
 async function login(){const auth=new URL('/authorize',TARGET.issuer);for(const[k,v]of Object.entries({client_id:TARGET.client,redirect_uri:TARGET.callback,response_type:'code',scope:'openid email profile offline_access',login_hint:'signin',code_challenge_method:'S256',code_challenge:'c'.repeat(43),nonce:'n'.repeat(43),state:STATE}))auth.searchParams.set(k,v);const cookie=Buffer.from(JSON.stringify({version:2,state:STATE,createdAt:Date.now(),returnTo:audience==='member'?'/vault-member/':'/investor-portal/',audience,intent:'signin'})).toString('base64url')+'.signature';await emit(response(TARGET.stage+'/login?intent=signin&return=%2Fvault-member%2F',302,{}, {location:auth.href,'set-cookie':TARGET.flowCookie+'='+cookie+'; Secure; HttpOnly; SameSite=Lax'}));await emit(response(TARGET.callback+'?state='+(badState?'wrong':STATE)+'&code=private-synthetic-code',302,{}, {location:audience==='member'?'/vault-member/':'/investor-portal/','set-cookie':TARGET.sessionCookie+'=private-synthetic-session; Secure; HttpOnly; SameSite=Lax'}));await emit(response(TARGET.stage+'/api/auth/me',200,{identity:{provider:'obelisk',sub:subject,supabaseUserId:wrongActor?OTHER:ID}}));await emit(response(TARGET.stage+'/api/auth/session',200,{ok:true,supabase:{access_token:TOKEN,user:{id:ID}}}));await emit(response(TARGET.data+'/rest/v1/vault_members?select=*&id=eq.'+ID,200,emptyMember?[]:{id:ID,username:memberName},{},'GET',TOKEN));if(audience==='investor'){if(adminRpc)await emit(response(TARGET.data+'/rest/v1/rpc/is_vault_admin',200,true,{},'POST',TOKEN));if(canonicalAdmin)await emit(response(TARGET.data+'/rest/v1/vault_members?id=eq.'+ID+'&select=username_lower',200,{username_lower:'vaultspark'},{},'GET',TOKEN));if(!adminRpc&&!canonicalAdmin)await emit(response(TARGET.data+'/rest/v1/rpc/get_my_investor_profile',200,{status:'active',tier:'lead',is_admin:false},{},'POST',TOKEN));await emit(response(TARGET.data+'/rest/v1/investor_updates?is_published=eq.true',200,emptyPublished?[]:[{id:'fixture-update',body_html:'<p>Published fixture body</p>',visibility_tier:'lead'}],{},'GET',TOKEN));}}
 const nativeRequest={get:async url=>{assert.equal(url,TARGET.data+'/auth/v1/user');return{status:()=>200,body:async()=>Buffer.from(JSON.stringify({id:ID}))};}};
 return{page,observer,emit,response,login,nativeRequest,changeUiName:v=>{memberName=v;}};
}

const h=x=>x.repeat(64),digest=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
function proposal(){const descriptor={schemaVersion:1,scope:CURRENT_PRODUCTION_SCOPE,file:'scripts/lib/current-stage-native-production.mjs',sha256:h('a'),exportName:'executeCurrentProductionNativePostflight',assertExportName:'consumeCurrentProductionNativePostflight',dependencyRows:[...REQUIRED_SOURCE_FILES,'scripts/lib/current-stage-native-production.mjs','scripts/lib/production-postflight.mjs','scripts/build-identity-migration-receipt.mjs','scripts/build-release-proof.mjs'].map(file=>({file,sha256:h('a')}))};const request={sourceCommit:'a'.repeat(40),sourceTreeSha:'b'.repeat(40),workflowRunId:1,workflowRunAttempt:1,installationPayloadSha256:h('c'),productionDeployment:{workerVersionId:'11111111-1111-4111-8111-111111111111',applicationInventorySha256:h('d')}};const pair={scope:CURRENT_PRODUCTION_SCOPE,environment:'production',sourceCommit:request.sourceCommit,sourceTreeSha:request.sourceTreeSha,workerVersionId:request.productionDeployment.workerVersionId,applicationInventorySha256:request.productionDeployment.applicationInventorySha256,backendSourceClosureSha256:h('e'),producerDescriptorSha256:digest(descriptor),allAffectedJourneysPassed:true,sameSubjectVerified:true,cleanupComplete:true,sharedIdentitySignupClaimed:false,newWebsiteProfileClaimed:false,finishedAt:new Date().toISOString(),cases:['member','investor'].map(audience=>({audience,intent:'signin',positiveUiPassed:true,ordinaryLogoutVerified:true,callbackBoundariesVerified:true,controlsVerified:true,authenticatedProbeVerified:true,accountChoiceVerified:true,newDropdownLogoutVerified:true,...(audience==='investor'?{investorAccessKind:'approved-investor',investorPrivateUiVerified:true,approvedInvestorVerified:true}: {})}))};return{descriptor,request,pair};}
test('production descriptor is a separate exact closed scope with whole source closure',()=>{const {descriptor:d}=proposal();assert.ok(validateCurrentProductionDescriptorShape(d));for(const change of [{scope:'s419-current-existing-actor-pair-v1'},{file:'scripts/verify-provider-journey.mjs'},{exportName:'arbitrary'},{dependencyRows:d.dependencyRows.slice(1)}])assert.throws(()=>validateCurrentProductionDescriptorShape({...d,...change}));});
test('new production verification preserves historical signup nonclaims and grants no execution capability',()=>{const f=proposal(),v=currentVerificationFromPair(f.pair,f.request,f.descriptor).verification;assert.equal(v.scope,'s419-current-production-account-verification-v1');assert.equal(v.newSharedIdentityCreated,false);assert.equal(v.sharedIdentitySignupClaimed,false);assert.equal(v.newWebsiteProfileClaimed,false);assert.equal(Object.hasOwn(v,'allFiveLegsPassed'),false);assert.throws(()=>consumeCurrentProductionNativePostflight(v));assert.throws(()=>consumeCurrentProductionPair(f.pair));});
test('stage, partial current journeys and wrong production association cannot become prod verification',()=>{for(const k of ['positiveUiPassed','ordinaryLogoutVerified','callbackBoundariesVerified','controlsVerified','authenticatedProbeVerified','accountChoiceVerified','newDropdownLogoutVerified']){const f=proposal();f.pair.cases[1][k]=false;assert.throws(()=>currentVerificationFromPair(f.pair,f.request,f.descriptor));}for(const change of [{environment:'staging'},{scope:'s419-current-existing-actor-pair-v1'},{workerVersionId:'other'},{backendSourceClosureSha256:null},{sharedIdentitySignupClaimed:true}]){const f=proposal();assert.throws(()=>currentVerificationFromPair({...f.pair,...change},f.request,f.descriptor));}});
test('caller JSON production context is rejected before any network or browser operation',async()=>{const prior=globalThis.fetch;let calls=0;globalThis.fetch=async()=>{calls++;throw Error('UNIT-no-network');};try{await assert.rejects(()=>executeCurrentProductionNativePostflight({context:{request:{phase:'production-postflight'}},channel:'chrome'}),/context-not-admitted/);assert.equal(calls,0);}finally{globalThis.fetch=prior;}});
test('production bracket requires its own exact source/version/resources/backend/inventory set',()=>{const b=Object.fromEntries(PRODUCTION_BRACKET_KEYS.map(k=>[k,k==='sourceCommit'?'a'.repeat(40):k==='workerVersionId'?'11111111-1111-4111-8111-111111111111':h('a')]));assert.ok(assertProductionBracket(b,b));for(const k of PRODUCTION_BRACKET_KEYS)assert.throws(()=>assertProductionBracket({...b,[k]:'wrong'},b));assert.throws(()=>assertProductionBracket({...b,stageManifestSha256:h('a')},b));});
test('production observer sees real-shaped production callback/SDK/private data and ignores stage events',async()=>{const f=productionFixture();await f.login();await f.observer.waitIdentity(10);await f.observer.validateNativeLifecycle();assert.equal((await f.observer.assertUi()).memberProfilePassed,true);f.observer.dispose();const g=productionFixture();await g.emit(g.response(TARGET.stage+'/api/auth/me',200,{identity:{provider:'obelisk',sub:SUB,supabaseUserId:ID}}));assert.equal(g.observer.project().edgeCompatibilityIdentityMatched,false);g.observer.dispose();});
test('production returning member requires bootstrap from its own fixed data origin',async()=>{
 const f=productionFixture({emptyMember:true});await f.login();await f.observer.validateNativeLifecycle();
 const route='/rest/v1/rpc/get_member_bootstrap',payload={member:{id:ID,username:'PrivateFixtureHandle'},events:[]};
 await f.emit(f.response(TARGET.data+route,200,payload,{},'POST',TOKEN));
 await assert.rejects(f.observer.assertUi(),/positive-owned-member/);
 await f.emit(f.response(PRODUCTION_TARGET.data+route,200,payload,{},'POST',TOKEN));
 assert.equal((await f.observer.assertUi()).memberProfilePassed,true);f.observer.dispose();
});
test('production menu helper cannot operate a staging page',async()=>{await assert.rejects(()=>productionDropdownLogout({url:()=>TARGET.stage},null,null),/fixed-origin/);});
test('schema2 boundary matches canonical result decoder and never accepts legacy allFive or missing backend proof',()=>{const f=proposal(),now=Date.now();Object.assign(f.request,{requestedAtEpochMs:now-10000,deadlineEpochMs:now+10000});const r={schemaVersion:2,scope:CURRENT_PRODUCTION_SCOPE,environment:'production',sourceCommit:f.request.sourceCommit,sourceTreeSha:f.request.sourceTreeSha,runId:1,runAttempt:1,installationPayloadSha256:f.request.installationPayloadSha256,startedAt:new Date(now-5000).toISOString(),finishedAt:new Date(now-1000).toISOString(),journeySha256:h('a'),identityReceiptSha256:h('b'),releaseProofSha256:h('c'),promotionReceiptSha256:h('d'),associationSha256:digest(f.request.productionDeployment),applicationInventorySha256:f.request.productionDeployment.applicationInventorySha256,overlayPathSetSha256:digest(CURRENT_PRODUCTION_OUTPUTS),backendSourceClosureSha256:h('e'),backendSourceVerified:true,allAffectedJourneysPassed:true,investorAccessKind:'approved-investor',investorPrivateUiVerified:true,approvedInvestorObserved:true,cleanupComplete:true,sharedIdentitySignupClaimed:false,newWebsiteProfileClaimed:false,metadataPublicationPending:true,fullReleaseAccepted:false};assert.equal(validateCurrentProductionResult(r,f.request),r);assert.throws(()=>validateCurrentProductionResult({...r,allFiveLegsPassed:true},f.request));assert.throws(()=>validateCurrentProductionResult({...r,backendSourceVerified:false},f.request));assert.throws(()=>consumeCurrentProductionNativePostflight(r));});

test('production admin requires actual role response, admin RPC+DOM, and never claims approved nonadmin investor',async()=>{const f=productionFixture({audience:'investor',adminRpc:true});await f.login();await f.observer.validateNativeLifecycle();assert.equal(f.observer.accessKind(),'admin');await assert.rejects(f.observer.assertUi(),/private-admin-ui/);await f.emit(f.response(PRODUCTION_TARGET.data+'/rest/v1/rpc/admin_get_all_investors',200,[],{},'POST',TOKEN));await f.observer.verifyAdminUi(10);const p=await f.observer.assertUi();assert.equal(p.investorAccessKind,'admin');assert.equal(p.approvedInvestorUiPassed,false);assert.equal(p.investorPrivateUiPassed,true);assert.equal((await f.observer.readPositiveUpdate()).publishedBodyVerified,true);f.observer.dispose();});
test('actual canonical own username fallback and empty admin published API are explicit empty observation',async()=>{const f=productionFixture({audience:'investor',canonicalAdmin:true,emptyPublished:true});await f.login();await f.observer.validateNativeLifecycle();assert.equal(f.observer.accessKind(),'admin');await f.emit(f.response(PRODUCTION_TARGET.data+'/rest/v1/rpc/admin_get_all_investors',200,[],{},'POST',TOKEN));await f.observer.verifyAdminUi(10);await f.observer.assertUi();const p=await f.observer.readPositiveUpdate();assert.equal(p.publishedEmptyStateVerified,true);assert.equal(p.publishedBodyVerified,false);assert.equal(p.exactReturnedPublishedBodyMatched,false);f.observer.dispose();});
test('client admin flag, unauthorized roster and mismatched admin DOM cannot prove admin access',async()=>{const fake=productionFixture({audience:'investor',clientAdminOnly:true});await fake.login();await fake.observer.validateNativeLifecycle();await assert.rejects(fake.observer.verifyAdminUi(1),/actual-admin-role/);await assert.rejects(fake.observer.assertUi(),/positive-approved-investor/);fake.observer.dispose();const wrong=productionFixture({audience:'investor',adminRpc:true,adminDomBad:true});await wrong.login();await wrong.observer.validateNativeLifecycle();await wrong.emit(wrong.response(PRODUCTION_TARGET.data+'/rest/v1/rpc/admin_get_all_investors',200,[],{},'POST',TOKEN));await assert.rejects(()=>wrong.observer.verifyAdminUi(1),/actual-private-admin-ui/);wrong.observer.dispose();});
test('production admin verification is typed as admin and never approved-investor',()=>{const f=proposal();Object.assign(f.pair.cases[1],{investorAccessKind:'admin',investorPrivateUiVerified:true,approvedInvestorVerified:false,authenticatedAdminRouteVerified:true,publishedBodyVerified:false,publishedEmptyStateVerified:true});const r=currentVerificationFromPair(f.pair,f.request,f.descriptor).verification;assert.equal(r.investorAccessKind,'admin');assert.equal(r.approvedInvestorVerified,false);f.pair.cases[1].approvedInvestorVerified=true;assert.throws(()=>currentVerificationFromPair(f.pair,f.request,f.descriptor));});
test('authenticated admin route must return actual candidate HTML and strict security headers',async()=>{const G=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8',windowsHide:true}).trim(),html=execFileSync('git',['cat-file','blob',G+':investor-portal/admin/index.html'],{windowsHide:true}),url='https://vaultsparkstudios.com/investor-portal/admin/';const headers={'content-security-policy':"default-src 'self'; script-src 'self'",'x-content-type-options':'nosniff','strict-transport-security':'max-age=31536000','referrer-policy':'strict-origin-when-cross-origin'},response={status:()=>200,url:()=>url,allHeaders:async()=>headers,body:async()=>html};assert.equal((await assertAuthenticatedAdminResponse(response,url,G)).authenticatedCustomOriginParityVerified,true);await assert.rejects(()=>assertAuthenticatedAdminResponse({...response,status:()=>302},url,G));await assert.rejects(()=>assertAuthenticatedAdminResponse({...response,body:async()=>Buffer.from('<h1>Wrong admin</h1>')},url,G));await assert.rejects(()=>assertAuthenticatedAdminResponse({...response,allHeaders:async()=>({...headers,'x-content-type-options':'unsafe'})},url,G));});

const adminUrl = PRODUCTION_TARGET.stage + '/investor-portal/admin/';
const adminHeaders = {
  'content-security-policy': "default-src 'self'; script-src 'self'",
  'x-content-type-options': 'nosniff',
  'strict-transport-security': 'max-age=31536000',
  'referrer-policy': 'strict-origin-when-cross-origin'
};

function adminNavigation({ bytes = 101, worker = false, target = adminUrl, fail, error, missing } = {}) {
  const events = [];
  const response = {
    url: () => target, fromServiceWorker: () => worker, status: () => 200,
    finished: async () => { events.push('finish'); return error; },
    allHeaders: async () => ({ ...adminHeaders, [missing]: undefined })
  };
  const session = {
    async send(method, params) {
      const event = params ? [method, params.cacheDisabled] : [method];
      events.push(event);
      if (fail === method || fail === 'restore' && params?.cacheDisabled === false) throw Error(fail);
    },
    async detach() { events.push('detach'); }
  };
  const page = {
    context: () => ({ newCDPSession: async current => { assert.equal(current, page); return session; } }),
    async goto(url, options) {
      events.push('navigate');
      assert.equal(url, adminUrl);
      assert.deepEqual(options, { waitUntil: 'domcontentloaded', timeout: 30000 });
      if (fail === 'navigate') throw Error(fail);
      return response;
    },
    url: () => adminUrl,
    async evaluate() { events.push('measure'); return bytes; }
  };
  return { page, response, events };
}

test('both admin visits measure the original document with caching restored after each', async () => {
  const { page, response, events } = adminNavigation();
  const visit = [
    ['Network.enable'], ['Network.setCacheDisabled', true], 'navigate', 'finish', 'measure',
    ['Network.setCacheDisabled', false], 'detach'
  ];
  for (let i = 0; i < 2; i++) assert.equal(await readFreshAdminDocument(page), response);
  assert.deepEqual(events, [...visit, ...visit]);
});

test('local, substituted, unfinished and failed navigations cannot prove a network read', async () => {
  for (const [options, reason] of [
    [{ bytes: 0 }, /admin-network/], [{ bytes: null }, /admin-network/],
    [{ worker: true }, /admin-document/], [{ target: adminUrl + '?other' }, /admin-document/],
    [{ error: Error('connection closed') }, /admin-incomplete/], [{ fail: 'navigate' }, /navigate/],
    [{ fail: 'restore' }, /restore/]
  ]) {
    const { page, events } = adminNavigation(options);
    await assert.rejects(() => readFreshAdminDocument(page), reason);
    assert.deepEqual(events.slice(-2), [['Network.setCacheDisabled', false], 'detach']);
    assert.equal(events.filter(e => e === 'navigate').length, 1);
  }
});

test('a browser without cache controls cannot quietly fall back to cached verification', async () => {
  for (const fail of ['Network.enable', 'Network.setCacheDisabled']) {
    const { page, events } = adminNavigation({ fail });
    await assert.rejects(() => readFreshAdminDocument(page), { message: fail });
    assert.equal(events.includes('navigate'), false);
    assert.equal(events.at(-1), 'detach');
  }
});

test('a fresh document still needs all four security headers on every visit', async () => {
  for (const [missing, code] of [
    ['content-security-policy', 'csp'], ['x-content-type-options', 'nosniff'],
    ['strict-transport-security', 'hsts'], ['referrer-policy', 'referrer']
  ]) {
    const { page } = adminNavigation({ missing });
    const response = await readFreshAdminDocument(page);
    await assert.rejects(() => assertAuthenticatedAdminResponse(response, adminUrl, 'a'.repeat(40)),
      { message: 'current-stage-native:authenticated-admin-headers-' + code });
  }
});

test('production observer never releases an actor UUID fixture handoff',async()=>{const f=productionFixture();await f.login();await f.observer.validateNativeLifecycle();await f.observer.assertUi();assert.throws(()=>f.observer.stageFixtureUserId(),/stage-handoff-not-authorized/);f.observer.dispose();});
test('a prefetch the edge refused is not a login, before or after the real one, and an unreadable navigation is still held',async()=>{
 const refuse=(f,navigation)=>{const r=f.response(PRODUCTION_TARGET.stage+'/login?intent=signin',503,{}, {},'GET',null,{navigation,resourceType:navigation?'document':'other'});r.body=async()=>{throw Error('Protocol error (Network.getResponseBody): No resource with given identifier found');};return r;};
 const f=productionFixture();await f.emit(refuse(f,false));assert.deepEqual(f.observer.project().holdReasons,[]);assert.equal(f.observer.project().samePageCallbackObserved,false);
 await f.login();await f.emit(refuse(f,false));assert.deepEqual(f.observer.project().holdReasons,[]);assert.equal(f.observer.project().samePageCallbackObserved,true);f.observer.dispose();
 const alone=productionFixture();await alone.emit(refuse(alone,false));await alone.emit(alone.response(PRODUCTION_TARGET.callback+'?state='+STATE+'&code=unit-only',302,{}, {location:'/vault-member/'}));assert.ok(alone.observer.project().holdReasons.includes('same-page-native-callback'));alone.observer.dispose();
 const g=productionFixture();await g.emit(refuse(g,true));assert.deepEqual(g.observer.project().holdReasons,['login-navigation-status']);g.observer.dispose();
});
test('a real sign-in visit that answers a readable error is held even when a later sign-in works',async()=>{
 for(const status of [200,204,500,503]){const f=productionFixture();await f.emit(f.response(PRODUCTION_TARGET.stage+'/login?intent=signin',status,{ok:false,code:'auth_store_unavailable'}));assert.deepEqual(f.observer.project().holdReasons,['login-navigation-status']);await f.login();assert.ok(f.observer.project().holdReasons.includes('login-navigation-status'));f.observer.dispose();}
});

test('postflight keeps compiled build details from the single installation-bound report', () => {
  const frozen = { sourceCommit: 'a'.repeat(40), sourceTreeSha: 'b'.repeat(40), verifierContractSha256: 'c'.repeat(64) };
  const base = { publicSafe: true, releaseState: 'hold', build: { sha: frozen.sourceCommit, shellVersion: 'compiled' },
    productionWorkerRoutes: { source: 'fixture' }, productionDeploy: { source: 'fixture' } };
  const report = Buffer.from(JSON.stringify(base));
  const digest = bytes => createHash('sha256').update(bytes).digest('hex');
  const row = { file: 'api/release-proof.json', sha256: digest(report), bytes: report.length };
  const snapshot = { ...frozen, scope: 's419-current-materializer-snapshot-v1', schemaVersion: 1, rows: [row] };
  const input = (snapshot, body = report, expected) => {
    const bytes = Buffer.from(JSON.stringify(snapshot));
    return compiledPostflightBase(frozen, expected ?? digest(bytes), bytes, body);
  };
  assert.deepEqual(input(snapshot), base);
  assert.throws(() => input(snapshot, report, '0'.repeat(64)), /snapshot-digest/);
  for (const field of ['sourceCommit', 'sourceTreeSha', 'verifierContractSha256', 'scope', 'schemaVersion']) {
    assert.throws(() => input({ ...snapshot, [field]: null }), /snapshot-source/);
  }
  for (const rows of [[], [row, row], [{ ...row, bytes: row.bytes + 1 }], [{ ...row, file: 'other' }]]) {
    assert.throws(() => input({ ...snapshot, rows }), /snapshot-report/);
  }
  assert.throws(() => input(snapshot, Buffer.alloc(report.length)), /snapshot-report/);
  for (const wrong of [{ publicSafe: false }, { build: { sha: 'd'.repeat(40) } },
    { releaseState: 'ready' }, { productionPostflight: {} }]) {
    const body = Buffer.from(JSON.stringify({ ...base, ...wrong }));
    const rows = [{ ...row, sha256: digest(body), bytes: body.length }];
    assert.throws(() => input({ ...snapshot, rows }, body), /compiled-report/);
  }
});
