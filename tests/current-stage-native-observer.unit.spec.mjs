// Synthetic Page/HTTP unit fixtures only; no browser, network or native proof.
import test from 'node:test';import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {TARGET,plan,eligibleInvestor,attachSelectedObserver,memberDom,investorDom,nativeBridgeDom,publishedBodyDom,createPairCapability,assertPairComplete,prepareDurableLogoutCapture} from '../scripts/lib/current-stage-native-observer.mjs';
const ID='11111111-1111-4111-8111-111111111111',OTHER='22222222-2222-4222-8222-222222222222',SUB='private-synthetic-provider-sub',STATE='s'.repeat(43),TOKEN='e30.'+Buffer.from(JSON.stringify({sub:ID})).toString('base64url')+'.private-synthetic-signature';
const MEMBER_BOOTSTRAP=TARGET.data+'/rest/v1/rpc/get_member_bootstrap';
const BOOTSTRAP={member:{id:ID,username:'PrivateFixtureHandle'},events:[]};
function fixture({emptyMember=false,badState=false,wrongActor=false,audience="member",wrongBody=false,hiddenBody=false,pairCapability=null,subject=SUB}={}){
 const frame={},handlers=new Map();let memberName='PrivateFixtureHandle';
 const page={locator:()=>({filter(){return this;},first(){return this;},getAttribute:async()=> 'fixture-update',locator:()=>({click:async()=>{},waitFor:async()=>{if(hiddenBody)throw Error('hidden-body');}})}),mainFrame:()=>frame,on:(n,f)=>handlers.set(n,f),off:n=>handlers.delete(n),evaluate:async(fn,arg)=>{const before={document:globalThis.document,getComputedStyle:globalThis.getComputedStyle,window:globalThis.window};const b={innerHTML:wrongBody?'<p>Wrong nonempty body</p>':'<p>Published fixture body</p>',innerText:'Visible fixture text',hidden:hiddenBody,closest:()=>hiddenBody?{}:null,getClientRects:()=>hiddenBody?[]:[{}],style:{display:'block',visibility:'visible'}};globalThis.window={VSSupabase:{auth:{getSession:async()=>({data:{session:{access_token:TOKEN,user:{id:ID}}}})}},VSAuthReady:Promise.resolve({authenticated:true}),VSCompatibilitySession:{access_token:TOKEN,refresh_token:'private-synthetic-refresh',user:{id:ID}},VSObeliskIdentity:{supabaseUserId:ID,sub:subject},VSInvestorProfile:{status:'active',tier:'lead',is_admin:false}};globalThis.document={querySelectorAll:()=>[{getAttribute:()=> 'fixture-update',querySelector:()=>b}],createElement:()=>({innerHTML:''}),querySelector:s=>s==='#investor-main'?{style:{display:'block'}}:s==='#dashboard-view'?{style:{display:'block'}}:s==='#auth-view'?{style:{display:'none'}}:s==='#profile-username'?{textContent:memberName}:null};globalThis.getComputedStyle=e=>e.style;try{return await fn(arg);}finally{for(const[k,v]of Object.entries(before))if(v===undefined)delete globalThis[k];else globalThis[k]=v;}}};
 const observer=attachSelectedObserver(page,plan(audience,'signin'),pairCapability);
 const response=(url,status,b={},headers={},method='GET',bearer=null,requestShape={})=>{const result={url:()=>url,status:()=>status,frame:()=>requestShape.frame||frame,headerValue:async n=>headers[n.toLowerCase()]||null,headers:()=>headers,headersArray:async()=>Object.entries(headers).map(([name,value])=>({name,value})),body:async()=>Buffer.from(JSON.stringify(b)),request:()=>({url:()=>url,frame:()=>requestShape.frame||frame,method:()=>method,isNavigationRequest:()=>requestShape.navigation??['/login','/login/','/auth/callback','/auth/callback/'].includes(new URL(url).pathname),resourceType:()=>requestShape.resourceType??(['/login','/login/','/auth/callback','/auth/callback/'].includes(new URL(url).pathname)?'document':'fetch'),headerValue:async n=>n==='authorization'&&bearer?'Bearer '+bearer:null})};const request=result.request();result.request=()=>request;return result;};
 function begin(r){handlers.get('request')(r.request());}
 async function emit(r){begin(r);handlers.get('response')(r);await observer.drain();}
 async function login(){const auth=new URL('/authorize',TARGET.issuer);for(const[k,v]of Object.entries({client_id:TARGET.client,redirect_uri:TARGET.callback,response_type:'code',scope:'openid email profile offline_access',login_hint:'signin',code_challenge_method:'S256',code_challenge:'c'.repeat(43),nonce:'n'.repeat(43),state:STATE}))auth.searchParams.set(k,v);const cookie=Buffer.from(JSON.stringify({version:2,state:STATE,createdAt:Date.now(),returnTo:audience==='member'?'/vault-member/':'/investor-portal/',audience,intent:'signin'})).toString('base64url')+'.signature';await emit(response(TARGET.stage+'/login?intent=signin&return=%2Fvault-member%2F',302,{}, {location:auth.href,'set-cookie':TARGET.flowCookie+'='+cookie+'; Secure; HttpOnly; SameSite=Lax'}));await emit(response(TARGET.callback+'?state='+(badState?'wrong':STATE)+'&code=private-synthetic-code',302,{}, {location:audience==='member'?'/vault-member/':'/investor-portal/','set-cookie':TARGET.sessionCookie+'=private-synthetic-session; Secure; HttpOnly; SameSite=Lax'}));await emit(response(TARGET.stage+'/api/auth/me',200,{identity:{provider:'obelisk',sub:subject,supabaseUserId:wrongActor?OTHER:ID}}));await emit(response(TARGET.stage+'/api/auth/session',200,{ok:true,supabase:{access_token:TOKEN,user:{id:ID}}}));await emit(response(TARGET.data+'/rest/v1/vault_members?select=*&id=eq.'+ID,200,emptyMember?[]:{id:ID,username:memberName},{},'GET',TOKEN));if(audience==='investor'){await emit(response(TARGET.data+'/rest/v1/rpc/get_my_investor_profile',200,{status:'active',tier:'lead',is_admin:false},{},'POST',TOKEN));await emit(response(TARGET.data+'/rest/v1/investor_updates?is_published=eq.true',200,[{id:'fixture-update',body_html:'<p>Published fixture body</p>',visibility_tier:'lead'}],{},'GET',TOKEN));}}
 const nativeRequest={get:async url=>{assert.equal(url,TARGET.data+'/auth/v1/user');return{status:()=>200,body:async()=>Buffer.from(JSON.stringify({id:ID}))};}};
 return{page,observer,emit,begin,respond:r=>handlers.get('response')(r),enqueue:r=>{begin(r);handlers.get('response')(r);},response,login,nativeRequest,changeUiName:v=>{memberName=v;}};
}
test('real observer expressions correlate callback, compatibility and owned visible member',async()=>{const f=fixture();await f.login();await f.observer.waitIdentity(10);await f.observer.validateNativeLifecycle();assert.equal((await f.observer.assertUi()).memberProfilePassed,true);f.observer.dispose();});
test('successful-looking UI cannot replace actual app SDK bridge',async()=>{const f=fixture();await f.login();await assert.rejects(f.observer.assertUi(),/native-correlated-session/);f.observer.dispose();});
test('member200 empty response cannot replace existing owned profile',async()=>{const f=fixture({emptyMember:true});await f.login();await f.observer.validateNativeLifecycle();await assert.rejects(f.observer.assertUi(),/positive-owned-member/);f.observer.dispose();});
test('the controls username projection cannot block or supply owned profile evidence',async()=>{
 const f=fixture({emptyMember:true});await f.login();await f.observer.validateNativeLifecycle();
 const username=f.response(TARGET.data+'/rest/v1/vault_members?select=username&id=eq.'+ID,200,{}, {},'GET',TOKEN);
 let reads=0;username.body=async()=>{reads++;throw Error('unneeded-username-body');};
 await f.emit(username);
 assert.equal(reads,0);assert.deepEqual(f.observer.project().holdReasons,[]);
 await assert.rejects(f.observer.assertUi(),/positive-owned-member/);
 await f.emit(f.response(MEMBER_BOOTSTRAP,200,BOOTSTRAP,{},'POST',TOKEN));
 assert.equal((await f.observer.assertUi()).memberProfilePassed,true);f.observer.dispose();
});
test('unavailable display reads neither supply nor invalidate a member profile',async()=>{
 const f=fixture({emptyMember:true});await f.login();await f.observer.validateNativeLifecycle();
 let reads=0;
 for(const fields of ['points','created_at','points,created_at','plan_key,is_sparked,username','username,points,plan_key,achievements']){
  const url=TARGET.data+'/rest/v1/vault_members?select='+encodeURIComponent(fields)+'&id=eq.'+ID;
  const widget=f.response(url,200,[BOOTSTRAP.member],{},'GET',TOKEN);
  widget.body=async()=>{reads++;throw Error('Unavailable display read');};
  await f.emit(widget);
  await f.emit(f.response(url,200,[BOOTSTRAP.member],{},'GET',TOKEN));
 }
 assert.equal(reads,0);assert.deepEqual(f.observer.project().holdReasons,[]);
 await assert.rejects(f.observer.assertUi(),/positive-owned-member/);
 await f.emit(f.response(MEMBER_BOOTSTRAP,200,BOOTSTRAP,{},'POST',TOKEN));
 assert.equal((await f.observer.assertUi()).memberProfilePassed,true);f.observer.dispose();
});
test('unavailable profile, admin, unknown and ambiguous reads still stop verification',async()=>{
 for(const query of ['', '&select=*','&select=id,username','&select=username_lower','&select=points&select=id,username','&select=other']){
  const f=fixture({emptyMember:true});await f.login();await f.observer.validateNativeLifecycle();
  await f.emit(f.response(MEMBER_BOOTSTRAP,200,BOOTSTRAP,{},'POST',TOKEN));
  const row=f.response(TARGET.data+'/rest/v1/vault_members?id=eq.'+ID+query,200,{}, {},'GET',TOKEN);
  row.body=async()=>{throw Error('Unavailable profile read');};
  await f.emit(row);
  assert.deepEqual(f.observer.project().holdReasons,['portal-data-response-unavailable']);
  await assert.rejects(f.observer.assertUi(),/native-correlated-session-required/);
  f.observer.dispose();
 }
});
test('returning member bootstrap must match the actual visible dashboard username',async()=>{
 const f=fixture({emptyMember:true});await f.login();await f.observer.validateNativeLifecycle();
 await f.emit(f.response(MEMBER_BOOTSTRAP,200,BOOTSTRAP,{},'POST',TOKEN));
 f.changeUiName('ForeignVisibleHandle');await assert.rejects(f.observer.assertUi(),/positive-owned-member/);
 f.changeUiName(BOOTSTRAP.member.username);assert.equal((await f.observer.assertUi()).memberProfilePassed,true);
 assert.equal(JSON.stringify(f.observer.project()).includes(BOOTSTRAP.member.username),false);f.observer.dispose();
});
test('bootstrap body is read before a prior response leaves the observation queue',async()=>{
 const f=fixture({emptyMember:true});await f.login();await f.observer.validateNativeLifecycle();
 let finish;
 const pending=f.response(TARGET.stage+'/api/auth/me',200);
 pending.body=()=>new Promise(resolve=>{finish=()=>resolve(Buffer.from('{}'));});
 f.enqueue(pending);
 const bootstrap=f.response(MEMBER_BOOTSTRAP,200,BOOTSTRAP,{},'POST',TOKEN);
 const responseBody=bootstrap.body;
 let released=false;
 bootstrap.body=()=>{if(released)throw Error('Response body was evicted');return responseBody();};
 f.enqueue(bootstrap);
 released=true;finish();
 await f.observer.drain();
 assert.equal((await f.observer.assertUi()).memberProfilePassed,true);f.observer.dispose();
});
test('an unrelated directory response does not compete with the owned member bootstrap',async()=>{
 const f=fixture({emptyMember:true});await f.login();await f.observer.validateNativeLifecycle();
 const publicList=f.response(TARGET.data+'/rest/v1/vault_members?select=username,points&public_profile=eq.true',200,[],{},'GET',TOKEN);
 let reads=0;publicList.body=async()=>{reads++;throw Error('Response body was evicted');};
 await f.emit(publicList);
 assert.equal(reads,0);
 await f.emit(f.response(MEMBER_BOOTSTRAP,200,BOOTSTRAP,{},'POST',TOKEN));
 assert.equal((await f.observer.assertUi()).memberProfilePassed,true);f.observer.dispose();
});
test('unowned or unsuccessful bootstrap cannot prove a member dashboard',async()=>{
 const f=fixture({emptyMember:true});await f.login();await f.observer.validateNativeLifecycle();
 const cases=[
  {data:{member:{...BOOTSTRAP.member,id:OTHER}}},
  {data:{member:{...BOOTSTRAP.member,username:'  '}}},
  {data:{...BOOTSTRAP,error:'no_member'}},
  {data:{error:'no_member'}},
  {status:401},
  {method:'GET'},
  {bearer:'private-different-token'},
  {url:TARGET.stage+'/rest/v1/rpc/get_member_bootstrap'},
  {url:MEMBER_BOOTSTRAP+'?select=member'},
  {shape:{frame:{}}},
 ];
 for(const {url=MEMBER_BOOTSTRAP,status=200,data=BOOTSTRAP,method='POST',bearer=TOKEN,shape={}} of cases){
  await f.emit(f.response(url,status,data,{},method,bearer,shape));
  await assert.rejects(f.observer.assertUi(),/positive-owned-member/);
 }
 assert.deepEqual(f.observer.project().holdReasons,[]);f.observer.dispose();
});
test('chooser reauthentication waits for a fresh bootstrap even with the dashboard already visible',async()=>{
 const f=fixture({emptyMember:true});await f.login();await f.observer.validateNativeLifecycle();
 await f.emit(f.response(MEMBER_BOOTSTRAP,200,BOOTSTRAP,{},'POST',TOKEN));await f.observer.assertUi();
 await f.observer.prepareAccountChoice();await f.login();await f.observer.validateNativeLifecycle();
 await assert.rejects(f.observer.assertUi(),/positive-owned-member/);
 const ready=f.observer.assertUi(1000);
 await f.emit(f.response(MEMBER_BOOTSTRAP,200,BOOTSTRAP,{},'POST',TOKEN));
 assert.equal((await ready).memberProfilePassed,true);f.observer.dispose();
});
test('different displayed member cannot pass',async()=>{const f=fixture();await f.login();await f.observer.validateNativeLifecycle();f.changeUiName('ForeignVisibleHandle');await assert.rejects(f.observer.assertUi(),/positive-owned-member/);f.observer.dispose();});
test('wrong callback state remains held',async()=>{const f=fixture({badState:true});await f.login();assert.ok(f.observer.project().holdReasons.includes('same-page-native-callback'));await assert.rejects(f.observer.waitIdentity(10),/held/);f.observer.dispose();});
test('cross-joined provider/compatibility identities refuse',async()=>{const f=fixture({wrongActor:true});await f.login();await assert.rejects(f.observer.waitIdentity(10),/edge-compatibility-user-mismatch/);f.observer.dispose();});
test('private callback/state/session/token/member values never enter projected receipt',async()=>{const f=fixture();await f.login();const text=JSON.stringify(f.observer.project());for(const v of[ID,SUB,STATE,TOKEN,'private-synthetic-code','private-synthetic-session','PrivateFixtureHandle'])assert.equal(text.includes(v),false);assert.match(f.observer.project().subjectDigest,/^[a-f0-9]{64}$/);f.observer.dispose();});
test('approved investor positive requires real content within observed tier, without admin bypass',()=>{const profile={status:'active',tier:'lead',is_admin:false},row={id:'synthetic-update',body_html:'<p>Owned published fixture</p>',visibility_tier:'lead'};assert.equal(eligibleInvestor(profile,[row]),true);for(const[p,rows]of[[{...profile,is_admin:true},[row]],[{...profile,status:'pending'},[row]],[profile,[]],[profile,[{...row,body_html:''}]],[profile,[{...row,visibility_tier:'strategic'}]]])assert.equal(eligibleInvestor(p,rows),false);});
test('late actor mismatch after positive UI prevents final selected acceptance',async()=>{const f=fixture();await f.login();await f.observer.validateNativeLifecycle();assert.equal((await f.observer.assertUi()).memberProfilePassed,true);await f.emit(f.response(TARGET.stage+'/api/auth/me',200,{identity:{provider:'obelisk',sub:'different-private-sub',supabaseUserId:OTHER}}));assert.ok(f.observer.project().holdReasons.includes('native-actor-changed'));await assert.rejects(f.observer.finalize(),/final-selected-observation/);f.observer.dispose();});
test('actual published row body observer matches source response exactly',async()=>{const f=fixture({audience:'investor'});await f.login();await f.observer.validateNativeLifecycle();assert.equal((await f.observer.assertUi()).approvedInvestorUiPassed,true);assert.equal((await f.observer.readPositiveUpdate()).exactReturnedPublishedBodyMatched,true);f.observer.dispose();});
test('correct update ID with wrong nonempty body refuses',async()=>{const f=fixture({audience:'investor',wrongBody:true});await f.login();await f.observer.validateNativeLifecycle();await f.observer.assertUi();await assert.rejects(f.observer.readPositiveUpdate(),/exact-visible-body/);f.observer.dispose();});
test('hidden selected published body refuses',async()=>{const f=fixture({audience:'investor',hiddenBody:true});await f.login();await f.observer.validateNativeLifecycle();await f.observer.assertUi();await assert.rejects(f.observer.readPositiveUpdate());f.observer.dispose();});
async function finishPairCase(f,audience,dispose=true){
 await f.login();await f.observer.waitIdentity(10);await f.observer.validateNativeLifecycle();await f.observer.assertUi();if(audience==='investor')await f.observer.readPositiveUpdate();
 await f.observer.prepareLogout();
 await f.emit(f.response(TARGET.stage+'/api/auth/logout',200,{ok:true,providerLogout:{attempted:true,revoked:['refresh_token'],failed:[]},storeCleared:true},{},'POST'));
 await f.emit(f.response(TARGET.data+'/auth/v1/logout?scope=local',204,{}, {},'POST',TOKEN));
 await f.observer.waitLogout(10);await f.observer.confirmLoggedOut({get:async u=>f.response(u,u.endsWith('/me')?200:401,u.endsWith('/me')?{identity:null}:{code:'not_authenticated'})},{cookies:async()=>[]});
 await f.observer.finalize();if(dispose)f.observer.dispose();
}
test('logout captures edge and SDK network evidence before the signed-out navigation', async () => {
 const f = fixture();
 const edgeBody = {ok:true, providerLogout:{attempted:true,revoked:['refresh_token','access_token'],failed:[]},storeCleared:true};
 const edge = f.response(TARGET.stage+'/api/auth/logout',200,edgeBody,{},'POST');
 const native = f.response(TARGET.data+'/auth/v1/logout?scope=local',204,{}, {},'POST',TOKEN);
 const request = native.request();
 let navigated = false;
 edge.body = async () => {
  assert.equal(navigated,false,'Chrome only retains the outgoing response before navigation');
  return Buffer.from(JSON.stringify(edgeBody));
 };
 request.headerValue = async name => {
  assert.equal(navigated,false,'the outgoing SDK request must be captured before navigation');
  return name==='authorization'?'Bearer '+TOKEN:null;
 };
 native.request = () => request;
 await f.login();
 await f.observer.validateNativeLifecycle();
 await f.observer.assertUi();
 await f.observer.prepareLogout();
 f.enqueue(edge);
 f.enqueue(native);
 navigated = true;
 const cancelledHomepageCheck = f.response(TARGET.stage+'/api/auth/me',200,{identity:null});
 cancelledHomepageCheck.body = async () => { throw Error('Browser navigated before the ambient request finished'); };
 f.enqueue(cancelledHomepageCheck);
 await f.observer.waitLogout(50);
 const api = {get: async url => f.response(url,url.endsWith('/me')?200:401,url.endsWith('/me')?{identity:null}:{code:'not_authenticated'})};
 await assert.rejects(f.observer.confirmLoggedOut(api,{cookies:async()=>[{name:TARGET.sessionCookie}]}),/normal-logout-before-anonymous-probes/);
 await f.observer.confirmLoggedOut(api,{cookies:async()=>[]});
 await f.observer.finalize();
 assert.deepEqual(f.observer.project().holdReasons,[]);
 f.observer.dispose();
});
test('durable logout capture reads the exact response even when navigation suppresses loadingFinished', async () => {
 const client = new EventEmitter();
 const calls = [];
 client.send = async (method, options) => {
  calls.push([method, options]);
  if (method === 'Page.getFrameTree') return {frameTree:{frame:{id:'main'}}};
  if (method === 'Network.getResponseBody') return {body:'{"ok":true}',base64Encoded:false};
 };
 client.detach = async () => { calls.push(['detach']); };
 const endpoint = TARGET.stage+'/api/auth/logout';
 const monitor = await prepareDurableLogoutCapture({newCDPSession:async()=>client},{},endpoint);
 const request = requestId => ({requestId,frameId:'main',request:{url:endpoint,method:'POST'}});
 client.emit('Network.requestWillBeSent',request('before-arm'));
 monitor.arm();
 client.emit('Network.requestWillBeSent',{...request('foreign-frame'),frameId:'iframe'});
 client.emit('Network.requestWillBeSent',request('actual'));
 client.emit('Network.responseReceived',{requestId:'actual',frameId:'main',response:{url:endpoint,status:200}});
 assert.deepEqual(await monitor.body(200),{ok:true});
 assert.deepEqual(calls.at(-1),['Network.getResponseBody',{requestId:'actual'}]);
 await assert.rejects(monitor.body(403),/durable-logout-response-mismatch/);
 client.emit('Network.requestWillBeSent',request('duplicate'));
 await assert.rejects(monitor.body(200),/durable-logout-response-unavailable/);
 await monitor.close();
 assert.deepEqual(calls.at(-1),['detach']);
});
test('logout only accepts the armed same-page action with a successful provider response', async () => {
 const f = fixture();
 const body = {ok:true,providerLogout:{attempted:true,revoked:['refresh_token'],failed:[]},storeCleared:true};
 await f.login();
 await f.observer.validateNativeLifecycle();
 await f.observer.assertUi();
 const old = f.response(TARGET.stage+'/api/auth/logout',200,body,{},'POST');
 f.begin(old);
 await f.observer.prepareLogout();
 f.respond(old);
 await f.emit(f.response(TARGET.data+'/auth/v1/logout?scope=global',204,{}, {},'POST',TOKEN));
 const foreignFrame = f.response(TARGET.stage+'/api/auth/logout',200,body,{},'POST',null,{frame:{}});
 await f.emit(foreignFrame);
 assert.equal((await f.observer.logoutEvidence({cookies:async()=>[]})).edgeProviderLogoutObserved,false);
 await f.emit(f.response(TARGET.stage+'/api/auth/logout',200,{...body,providerLogout:{attempted:true,revoked:'refresh_token',failed:''}},{},'POST'));
 assert.equal((await f.observer.logoutEvidence({cookies:async()=>[]})).edgeProviderLogoutObserved,false);
 await f.emit(f.response(TARGET.stage+'/api/auth/logout',200,{...body,providerLogout:{attempted:true,revoked:[],failed:['refresh_token']}},{},'POST'));
 const reads = await f.observer.logoutEvidence({cookies:async()=>[]});
 assert.equal(reads.edgeProviderLogoutObserved,false);
 assert.equal(reads.nativeLocalLogoutObserved,false);
 await assert.rejects(f.observer.finalize(),/final-selected-observation-incomplete/);
 f.observer.dispose();
});
test('pair compares actual in-memory subjects across independent observer salts',async()=>{const pair=createPairCapability(),member=fixture({pairCapability:pair}),investor=fixture({audience:'investor',pairCapability:pair});await finishPairCase(member,'member');assert.throws(()=>assertPairComplete(pair));await finishPairCase(investor,'investor');assert.equal(assertPairComplete(pair),true);assert.throws(()=>assertPairComplete(pair));});
test('different native subject cannot satisfy same-account pair',async()=>{const pair=createPairCapability();await finishPairCase(fixture({pairCapability:pair}),'member');const investor=fixture({audience:'investor',pairCapability:pair,subject:'different-private-synthetic-sub'});await assert.rejects(()=>finishPairCase(investor,'investor'),/native-pair-different-account/);investor.observer.dispose();assert.throws(()=>assertPairComplete(pair));});
test('investor-first and forged pair capability refuse',async()=>{await assert.rejects(()=>finishPairCase(fixture({audience:'investor',pairCapability:createPairCapability()}),'investor'),/native-pair-case-order/);await assert.rejects(()=>finishPairCase(fixture({pairCapability:{}}),'member'),/native-pair-case-order/);});
test('current planning never creates a new account',()=>{assert.equal(plan('member','signin').intent,'signin');for(const a of ['member','investor'])assert.throws(()=>plan(a,'signup'));});
test('second login is refused unless an actual completed positive case arms chooser',async()=>{const f=fixture();await assert.rejects(f.observer.prepareAccountChoice(),/current-session/);await f.login();await f.login();assert.ok(f.observer.project().holdReasons.includes('single-same-page-login-required'));f.observer.dispose();});
test('separately armed chooser retains original actor and needs a new native lifecycle',async()=>{const f=fixture();await f.login();await f.observer.validateNativeLifecycle();await f.observer.assertUi();await f.observer.prepareAccountChoice();assert.equal(f.observer.project().accountChoiceReauths,1);await assert.rejects(f.observer.assertUi(),/correlated-session/);await f.login();await f.observer.validateNativeLifecycle();await f.observer.assertUi();await assert.rejects(f.observer.prepareAccountChoice(),/current-session/);f.observer.dispose();});
test('current staging never gains production admin acceptance from role RPC or client flag',async()=>{const f=fixture({audience:'investor'});await f.login();await f.observer.validateNativeLifecycle();await f.emit(f.response(TARGET.data+'/rest/v1/rpc/is_vault_admin',200,true,{},'POST',TOKEN));await assert.rejects(()=>f.observer.verifyAdminUi(1),/actual-admin-role-required/);const evaluate=f.page.evaluate;f.page.evaluate=(fn,args)=>fn===investorDom?Promise.resolve({profileReady:true,isAdmin:true,status:'active',tier:'lead',mainVisible:true}):evaluate(fn,args);await assert.rejects(f.observer.assertUi(),/positive-approved-investor/);f.observer.dispose();});

test('stage fixture UUID getter is unavailable before completed genuine member cleanup and absent from projection',async()=>{const early=fixture();assert.throws(()=>early.observer.stageFixtureUserId(),/not-authorized/);await early.login();await early.observer.validateNativeLifecycle();await early.observer.assertUi();assert.throws(()=>early.observer.stageFixtureUserId(),/not-authorized/);early.observer.dispose();const done=fixture();await finishPairCase(done,'member',false);assert.equal(done.observer.stageFixtureUserId(),ID);const projection=done.observer.project();assert.equal(projection.rawIdentifiersInProjection,false);assert.equal(Object.hasOwn(projection,'rawIdentifiersPersisted'),false);assert.equal(JSON.stringify(projection).includes(ID),false);done.observer.dispose();assert.throws(()=>done.observer.stageFixtureUserId(),/not-authorized/);});


test('non-navigation login preload never supplies flow, issuer or cookie authority before real navigation',async()=>{const f=fixture();await f.emit(f.response(TARGET.stage+'/login?intent=signin',302,{}, {location:'https://foreign.invalid/authorize','set-cookie':'untrusted'},'GET',null,{navigation:false,resourceType:'other'}));assert.deepEqual(f.observer.project().holdReasons,[]);assert.equal(f.observer.project().samePageCallbackObserved,false);await f.login();assert.deepEqual(f.observer.project().holdReasons,[]);assert.equal(f.observer.project().samePageCallbackObserved,true);f.observer.dispose();});
test('callback after preload alone cannot establish any same-page login',async()=>{const f=fixture();await f.emit(f.response(TARGET.stage+'/login?intent=signin',302,{}, {},'GET',null,{navigation:false,resourceType:'other'}));await f.emit(f.response(TARGET.callback+'?state='+STATE+'&code=unit-only',302,{}, {location:'/vault-member/'}));assert.ok(f.observer.project().holdReasons.includes('same-page-native-callback'));assert.equal(f.observer.project().samePageCallbackObserved,false);f.observer.dispose();});
test('actual login requires GET document navigation and main frame, not unknown classifications',async()=>{for(const shape of [{resourceType:'other'},{frame:{}},{method:'POST'},{missingClassifier:true},{unknownClassifier:true}]){const f=fixture(),r=f.response(TARGET.stage+'/login?intent=signin',302,{}, {},shape.method||'GET',null,shape);if(shape.missingClassifier||shape.unknownClassifier){const request=r.request();if(shape.missingClassifier)delete request.isNavigationRequest;else request.isNavigationRequest=()=>undefined;r.request=()=>request;}await f.emit(r);assert.equal(f.observer.project().holdReasons.length,1);assert.equal(f.observer.project().samePageCallbackObserved,false);f.observer.dispose();}});
test('late non-navigation preload does not reset a real flow or remove double-navigation rejection',async()=>{const f=fixture();await f.login();await f.emit(f.response(TARGET.stage+'/login?intent=signin',302,{}, {},'GET',null,{navigation:false,resourceType:'other'}));assert.deepEqual(f.observer.project().holdReasons,[]);await f.login();assert.ok(f.observer.project().holdReasons.includes('single-same-page-login-required'));f.observer.dispose();});
test('a prefetch the edge refused is not a login, before or after the real one, and an unreadable navigation is still held',async()=>{
 const refuse=(f,navigation)=>{const r=f.response(TARGET.stage+'/login?intent=signin',503,{}, {},'GET',null,{navigation,resourceType:navigation?'document':'other'});r.body=async()=>{throw Error('Protocol error (Network.getResponseBody): No resource with given identifier found');};return r;};
 const f=fixture();await f.emit(refuse(f,false));assert.deepEqual(f.observer.project().holdReasons,[]);assert.equal(f.observer.project().samePageCallbackObserved,false);
 await f.login();await f.emit(refuse(f,false));assert.deepEqual(f.observer.project().holdReasons,[]);assert.equal(f.observer.project().samePageCallbackObserved,true);f.observer.dispose();
 const alone=fixture();await alone.emit(refuse(alone,false));await alone.emit(alone.response(TARGET.callback+'?state='+STATE+'&code=unit-only',302,{}, {location:'/vault-member/'}));assert.ok(alone.observer.project().holdReasons.includes('same-page-native-callback'));alone.observer.dispose();
 const g=fixture();await g.emit(refuse(g,true));assert.deepEqual(g.observer.project().holdReasons,['login-navigation-status']);g.observer.dispose();
});
test('a real sign-in visit that answers a readable error is held even when a later sign-in works',async()=>{
 for(const status of [200,204,500,503]){const f=fixture();await f.emit(f.response(TARGET.stage+'/login?intent=signin',status,{ok:false,code:'auth_store_unavailable'}));assert.deepEqual(f.observer.project().holdReasons,['login-navigation-status']);await f.login();assert.ok(f.observer.project().holdReasons.includes('login-navigation-status'));f.observer.dispose();}
});
