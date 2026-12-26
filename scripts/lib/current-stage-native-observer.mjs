// Bounded selected-outcome observer. Import is inert; no browser/credential IO.
import crypto from 'node:crypto';
import {STAGE_PROVIDER,PRODUCTION_PROVIDER} from './current-stage-native-provider.mjs';
export const TARGET=Object.freeze({stage:'https://website.staging.vaultsparkstudios.com',data:'https://website-data.staging.vaultsparkstudios.com',issuer:STAGE_PROVIDER,client:'vaultsparkstudios-website',callback:'https://website.staging.vaultsparkstudios.com/auth/callback',flowCookie:'vs_obelisk_flow_staging',sessionCookie:'vs_portal_session_staging',workerVersion:'ec643bf4-eaec-4a4c-be46-caf755a25ac0'});
export const PRODUCTION_TARGET=Object.freeze({stage:'https://vaultsparkstudios.com',data:'https://fjnpzjjyhnpmunfoycrp.supabase.co',issuer:PRODUCTION_PROVIDER,client:'vaultsparkstudios-website',callback:'https://vaultsparkstudios.com/auth/callback',flowCookie:'vs_obelisk_flow',sessionCookie:'vs_portal_session'});
const need=(v,c)=>{if(!v)throw Error(c);},uuid=v=>typeof v==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(v);
const ranks=Object.freeze({standard:0,lead:1,strategic:2});
const MEMBER_BOOTSTRAP_PATH='/rest/v1/rpc/get_member_bootstrap';
// These exact widget projections cannot supply an owned profile or an admin
// lookup. Use the same predicate at capture and consumption so a background
// read is neither collected nor used as account evidence.
const displayOnlyFields=new Set([
 'username','points','created_at','points,created_at',
 'plan_key,is_sparked,username','username,points,plan_key,achievements',
]);
function displayOnlyMemberRead(url){
 const fields=url.searchParams.getAll('select');
 return fields.length===1&&displayOnlyFields.has(fields[0]);
}
export function plan(audience,intent){need(['member','investor'].includes(audience)&&intent==='signin','selected-case-invalid');need(audience==='member'||intent==='signin','investor-signup-has-no-existing-entry-ui');return{audience,intent,entry:audience==='member'?'/vault-member/#'+(intent==='signup'?'register':'login'):'/investor-portal/login/',profile:audience==='member'?'/vault-member/':'/investor-portal/',signout:audience==='member'?'#signout-btn':'#signOutBtn'};}
export function eligibleInvestor(profile,updates){return!!profile&&profile.is_admin!==true&&profile.status==='active'&&Object.hasOwn(ranks,profile.tier)&&Array.isArray(updates)&&updates.length>0&&updates.every(u=>typeof u.id==='string'&&typeof u.body_html==='string'&&u.body_html.trim()&&Object.hasOwn(ranks,u.visibility_tier)&&ranks[u.visibility_tier]<=ranks[profile.tier]);}
export function memberDom(){const d=document.querySelector('#dashboard-view'),u=document.querySelector('#profile-username'),a=document.querySelector('#auth-view');return{dashboardVisible:!!d&&getComputedStyle(d).display!=='none',authHidden:!!a&&getComputedStyle(a).display==='none',username:typeof u?.textContent==='string'?u.textContent.trim():''};}
export function investorDom(){const p=window.VSInvestorProfile;return{profileReady:!!p,isAdmin:p?.is_admin===true,status:p?.status||null,tier:p?.tier||null,mainVisible:!!document.querySelector('#investor-main')&&getComputedStyle(document.querySelector('#investor-main')).display!=='none'};}

// Mirrors the sealed application's VSAuthReady/rawSetSession result, entirely
// in memory. It issues no extra native checker request or credential entry.
export async function nativeBridgeDom(expected){
 let timer;try{
 const [ready,live]=await Promise.race([Promise.all([window.VSAuthReady,window.VSSupabase?.auth?.getSession()]),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('native-sdk-observation-timeout')),15000);})]),s=window.VSCompatibilitySession,i=window.VSObeliskIdentity,session=live?.data?.session;
 return{ready:ready?.authenticated===true&&!!session,tokenMatched:s?.access_token===expected.token&&session?.access_token===expected.token,userMatched:s?.user?.id===expected.id&&session?.user?.id===expected.id&&i?.supabaseUserId===expected.id&&i?.sub===expected.sub,refreshPresent:typeof s?.refresh_token==='string'&&s.refresh_token.length>0};
 }finally{clearTimeout(timer);}
}
// Actual app assigns update.body_html directly to this row's innerHTML. A
// detached template gives the browser's same serialization without rendering
// or executing the source. Only booleans leave this evaluation.
export function publishedBodyDom({id,html}){
 const row=[...document.querySelectorAll('.inv-update-row')].find(r=>r.getAttribute('data-id')===id),body=row?.querySelector('.inv-update-body');
 const template=document.createElement('template');template.innerHTML=html;
 const style=body?getComputedStyle(body):null;
 return{sameRow:!!row,exactRenderedHtml:!!body&&body.innerHTML===template.innerHTML,visible:!!body&&!body.hidden&&!body.closest('[hidden]')&&style.display!=='none'&&style.visibility!=='hidden'&&body.getClientRects().length>0,nonemptyVisibleText:!!body?.innerText?.trim()};
}

function flags(rows,name){const v=rows.find(r=>r.name.toLowerCase()==='set-cookie'&&r.value.startsWith(name+'='))?.value;return{value:v?.split(';')[0].slice(name.length+1)||null,secure:!!v&&/;\s*Secure/i.test(v),httpOnly:!!v&&/;\s*HttpOnly/i.test(v),sameSite:!!v&&/;\s*SameSite=Lax/i.test(v)};}
function safeReason(e){return typeof e?.message==='string'&&/^[a-z0-9:-]{1,110}$/.test(e.message)?e.message:'selected-observation-incomplete';}
async function body(r){const length=Number(r.headers()['content-length']||0);need(!length||length<=262144,'response-size-bound');let timer;let bytes;try{bytes=await Promise.race([r.body(),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('response-time-bound')),15000);})]);}finally{clearTimeout(timer);}need(bytes.length<=262144,'response-size-bound');try{return JSON.parse(bytes.toString());}catch{throw Error('response-json-invalid');}}
function captureRead(read, failure) {
 return read.then(value=>({value}), error=>{
  const code=safeReason(error);
  return {failure:code==='selected-observation-incomplete'?failure:code};
 });
}
async function capturedBody(captured) {
 const {value,failure}=await captured;
 need(!failure,failure);
 return value;
}

// Keep one logout response available if Chrome replaces the document before
// Playwright finishes reading it. This observes traffic without changing it.
export async function prepareDurableLogoutCapture(context, page, endpoint) {
 const session=await context.newCDPSession(page);
 try {
  const {frameTree}=await session.send('Page.getFrameTree');
  const frameId=frameTree.frame.id;
  await session.send('Network.enable',{maxTotalBufferSize:1048576,maxResourceBufferSize:262144,enableDurableMessages:true});
  let armed=false,requestId=null,status=null,ambiguous=false;
  session.on('Network.requestWillBeSent',event=>{
   if(!armed||event.frameId!==frameId||event.request.url!==endpoint||event.request.method!=='POST')return;
   if(requestId!==null){ambiguous=true;return;}
   requestId=event.requestId;
  });
  session.on('Network.responseReceived',event=>{
   if(event.requestId===requestId&&event.frameId===frameId&&event.response.url===endpoint)status=event.response.status;
  });
  return {
   arm(){armed=true;},
   async body(expectedStatus){
    const deadline=Date.now()+5000;
    while(!ambiguous&&Date.now()<deadline){
     if(status!==null){
      need(status===expectedStatus,'durable-logout-response-mismatch');
      const result=await session.send('Network.getResponseBody',{requestId}).catch(()=>null);
      if(result?.body){
       need(typeof result.body==='string'&&result.body.length<=349528,'response-size-bound');
       const bytes=Buffer.from(result.body,result.base64Encoded?'base64':'utf8');
       need(bytes.length<=262144,'response-size-bound');
       try{return JSON.parse(bytes.toString());}catch{throw Error('response-json-invalid');}
      }
     }
     await new Promise(resolve=>setTimeout(resolve,50));
    }
    throw Error('durable-logout-response-unavailable');
   },
   async close(){armed=false;await session.detach().catch(()=>{});},
  };
 }catch(error){await session.detach().catch(()=>{});throw error;}
}
// Source-owned current successor; historical producer remains byte-identical.
const pairCapabilities=new WeakMap();
export function createPairCapability(){const capability=Object.freeze({});pairCapabilities.set(capability,{first:null,cases:[]});return capability;}
export function assertPairComplete(capability){const p=pairCapabilities.get(capability);need(p&&p.cases.join(",")==="member,investor","native-pair-incomplete");p.first=null;pairCapabilities.delete(capability);return true;}
export function discardPairCapability(capability){const p=pairCapabilities.get(capability);if(p){p.first=null;p.cases.length=0;pairCapabilities.delete(capability);}}
function attachFixedObserver(page,selected,pairCapability,TARGET){
 const production=TARGET===PRODUCTION_TARGET;
 const salt=crypto.randomBytes(32),hash=s=>crypto.createHmac('sha256',salt).update(s).digest('hex');
 const dataPaths=['/auth/v1/logout','/rest/v1/vault_members','/rest/v1/rpc/get_my_investor_profile','/rest/v1/investor_updates',...(production?['/rest/v1/rpc/is_vault_admin','/rest/v1/rpc/admin_get_all_investors']:[])];
 const logoutRequests=new WeakMap();
 let durableLogout=null;
 let flow=null,callback=false,actor=null,compat=null,ownMember=null,investor=null,updates=null,nativeUser=false,uiPassed=false,contentPassed=false,logoutArmed=false,logout=null,nativeLogout=false,meNull=false,sessionDenied=false,stopped=false,seen=0,tail=Promise.resolve();let finalized=false,accountChoiceReauths=0,adminRpc=false,adminName=false,adminRosterCount=null,adminUiVerified=false,adminEmptyObserved=false;const holds=[];
 const hold=e=>{const c=safeReason(e);if(!holds.includes(c))holds.push(c);};
 async function observe(r, captured, responseBody){
  if(stopped)return;const u=new URL(r.url()),req=r.request();if(![TARGET.stage,TARGET.data].includes(u.origin))return;
  const stage=u.origin===TARGET.stage,authPaths=['/login','/login/','/auth/callback','/auth/callback/','/api/auth/me','/api/auth/session','/api/auth/logout'];
  const memberBootstrap=!stage&&selected.audience==='member'&&u.pathname===MEMBER_BOOTSTRAP_PATH;
  if(!memberBootstrap&&!(stage?authPaths:dataPaths).includes(u.pathname))return;need(++seen<=160,'response-count-bound');
  if(stage&&['/login','/login/'].includes(u.pathname)){
   need(typeof req.isNavigationRequest==='function','login-navigation-classification-required');const navigation=req.isNavigationRequest();need(typeof navigation==='boolean','login-navigation-classification-required');
   // A speculative prefetch can receive a flow cookie, but is never login authority.
   // Source speculation exclusions prevent that browser-side side effect as well.
   // The edge can also refuse the prefetch (503, no readable body); that is equally
   // no login. A real visit to the sign-in address must be the 302.
   if(!navigation)return;
   need(r.status()===302||logoutArmed,'login-navigation-status');
  }
  if(stage&&['/login','/login/'].includes(u.pathname)&&r.status()===302){
   need(req.method()==='GET'&&typeof req.resourceType==='function'&&req.resourceType()==='document','login-document-navigation-required');
   need(!flow&&!callback&&r.frame()===page.mainFrame(),'single-same-page-login-required');need(u.searchParams.get('intent')===selected.intent,'selected-intent-mismatch');
   const a=new URL(await r.headerValue('location')),cookies=flags(await r.headersArray(),TARGET.flowCookie);need(a.origin===TARGET.issuer&&a.searchParams.get('client_id')===TARGET.client&&a.searchParams.get('redirect_uri')===TARGET.callback&&a.searchParams.get('response_type')==='code'&&a.searchParams.get('scope')==='openid email profile offline_access'&&a.searchParams.get('login_hint')===selected.intent&&a.searchParams.get('code_challenge_method')==='S256'&&a.searchParams.get('code_challenge')?.length===43&&a.searchParams.get('nonce')?.length===43&&a.searchParams.get('state')?.length===43,'native-authorize-contract');
   need(cookies.value&&cookies.secure&&cookies.httpOnly&&cookies.sameSite,'flow-cookie-attributes');let context;try{context=JSON.parse(Buffer.from(cookies.value.split('.')[0],'base64url'));}catch{throw Error('signed-context-shape');}
   need(context.version===2&&context.state===a.searchParams.get('state')&&Number.isFinite(context.createdAt)&&context.intent===selected.intent&&context.audience===selected.audience&&typeof context.returnTo==='string','signed-context-fields');
   need(new URL(context.returnTo,TARGET.stage).origin===TARGET.stage&&context.returnTo.startsWith(selected.audience==='member'?'/vault-member/':'/investor-portal/'),'signed-return-audience');flow={state:a.searchParams.get('state'),returnTo:context.returnTo};return;
  }
  if(stage&&['/auth/callback','/auth/callback/'].includes(u.pathname)){
   need(flow&&r.frame()===page.mainFrame()&&u.searchParams.get('state')===flow.state&&!!u.searchParams.get('code')&&!u.searchParams.has('error')&&r.status()===302,'same-page-native-callback');const to=new URL(await r.headerValue('location'),TARGET.stage),c=flags(await r.headersArray(),TARGET.sessionCookie);need(to.origin===TARGET.stage&&to.pathname+to.search+to.hash===flow.returnTo&&c.secure&&c.httpOnly&&c.sameSite,'callback-return-cookie-contract');callback=true;flow.state=null;return;
  }
  if(stage){
   if(u.pathname==='/api/auth/logout'){
    if(captured){const {value:b,failure}=await captured;need(!failure,failure);const revocation=b?.providerLogout;logout=r.status()===200&&b?.ok===true&&b.storeCleared===true&&revocation?.attempted===true&&Array.isArray(revocation.revoked)&&revocation.revoked.includes('refresh_token')&&Array.isArray(revocation.failed)&&revocation.failed.length===0;}
    return;
   }
   // After the ordinary click, use the explicit cookie and anonymous endpoint
   // checks. Navigation can cancel the new page's incidental auth fetches.
   if(logoutArmed)return;
   const b=await (responseBody?capturedBody(responseBody):body(r));
   if(b.identity){need(callback&&b.identity.provider==='obelisk'&&typeof b.identity.sub==='string'&&uuid(b.identity.supabaseUserId),'native-identity-contract');const next={sub:b.identity.sub,id:b.identity.supabaseUserId};need(!actor||(actor.sub===next.sub&&actor.id===next.id),'native-actor-changed');actor=next;}
   if(u.pathname==='/api/auth/session'&&r.status()===200){need(b.ok===true&&typeof b.supabase?.access_token==='string'&&b.supabase.access_token.length<=8192&&uuid(b.supabase.user?.id),'compatibility-shape');let claims;try{claims=JSON.parse(Buffer.from(b.supabase.access_token.split('.')[1],'base64url'));}catch{throw Error('compatibility-shape');}need(claims.sub===b.supabase.user.id,'compatibility-user-mismatch');compat={token:b.supabase.access_token,id:b.supabase.user.id};}
   return;
  }
  if(!compat)return;
  if(u.pathname==='/auth/v1/logout'){
   if(captured){const {value:bearer,failure}=await captured;need(!failure,failure);nativeLogout=bearer==='Bearer '+compat.token&&[200,204].includes(r.status());}
   return;
  }
  if(logoutArmed)return;
  const bearer=await req.headerValue('authorization');if(bearer!=='Bearer '+compat.token)return;
  if(memberBootstrap&&(logout!==null||u.href!==TARGET.data+MEMBER_BOOTSTRAP_PATH||req.method()!=='POST'||r.frame()!==page.mainFrame()))return;
  // Only a read of the current member can supply the owned profile.
  if(u.pathname==='/rest/v1/vault_members'&&(req.method()!=='GET'
   ||u.searchParams.get('id')!=='eq.'+compat.id||displayOnlyMemberRead(u)))return;
  if(r.status()!==200)return;
  const b=await (responseBody?capturedBody(responseBody):body(r));
  if(memberBootstrap){
   const row=b?.member;
   if(!b?.error&&row?.id===compat.id&&typeof row.username==='string'&&row.username.trim())ownMember={id:row.id,username:row.username};
   return;
  }
  if(production&&u.pathname==='/rest/v1/rpc/is_vault_admin'&&req.method()==='POST'&&b===true)adminRpc=true;
  if(production&&u.pathname==='/rest/v1/vault_members'&&u.searchParams.get('id')==='eq.'+compat.id){const rows=Array.isArray(b)?b:[b];if(rows.some(x=>x?.username_lower==='vaultspark'&&(x.id==null||x.id===compat.id)))adminName=true;}
  if(production&&u.pathname==='/rest/v1/rpc/admin_get_all_investors'&&req.method()==='POST'&&Array.isArray(b)&&b.every(x=>x&&typeof x==='object'&&typeof x.id==='string'))adminRosterCount=b.length;
  if(u.pathname==='/rest/v1/vault_members'){const rows=Array.isArray(b)?b:[b];const row=rows.find(x=>x?.id===compat.id&&typeof x.username==='string'&&x.username);if(row)ownMember={id:row.id,username:row.username};}
  if(u.pathname==='/rest/v1/rpc/get_my_investor_profile'&&req.method()==='POST'&&b&&!Array.isArray(b)&&!b.error)investor={status:b.status,tier:b.tier,is_admin:b.is_admin===true};
  if(u.pathname==='/rest/v1/investor_updates'&&u.searchParams.get('is_published')==='eq.true'&&Array.isArray(b))updates=b.map(x=>({id:x.id,body_html:x.body_html,visibility_tier:x.visibility_tier}));
 }
 const requestHandler=request=>{
  if(!logoutArmed||request.method()!=='POST')return;
  const url=request.url();
  const kind=url===TARGET.stage+'/api/auth/logout'?'edge':url===TARGET.data+'/auth/v1/logout?scope=local'?'sdk':null;
  if(kind&&request.frame()===page.mainFrame())logoutRequests.set(request,kind);
 };
 const handler=r=>{
  const request=r.request(),kind=logoutRequests.get(request);let captured,responseBody;
  if(kind){
   // Start these reads on the response event. Chrome can evict the response
   // from the outgoing page while an earlier observation is still queued.
   captured=kind==='edge'?captureRead(body(r).catch(error=>{
    if(!durableLogout||!['selected-observation-incomplete','response-time-bound'].includes(safeReason(error)))throw error;
    return durableLogout.body(r.status());
   }),'edge-logout-response-unavailable'):
    captureRead(request.headerValue('authorization'),'native-logout-request-unavailable');
  }else if(!logoutArmed){
   const url=new URL(r.url());
   if(url.origin===TARGET.stage&&['/api/auth/me','/api/auth/session'].includes(url.pathname)){
    responseBody=captureRead(body(r),'stage-auth-response-unavailable');
   }
   if(url.origin===TARGET.data&&r.status()===200){
    const memberBootstrap=selected.audience==='member'&&url.href===TARGET.data+MEMBER_BOOTSTRAP_PATH&&request.method()==='POST';
    const memberRead=url.pathname==='/rest/v1/vault_members'&&request.method()==='GET'&&url.searchParams.has('id')&&!displayOnlyMemberRead(url);
    if(memberBootstrap||memberRead||(dataPaths.includes(url.pathname)&&!['/auth/v1/logout','/rest/v1/vault_members'].includes(url.pathname))){
     responseBody=captureRead(body(r),memberBootstrap?'member-bootstrap-response-unavailable':'portal-data-response-unavailable');
    }
   }
  }
  tail=tail.then(()=>observe(r,captured,responseBody)).catch(hold);
 };
 page.on('request',requestHandler);
 page.on('response',handler);
 const detach=()=>{page.off('request',requestHandler);page.off('response',handler);};
 const requireCorrelatedSession=()=>need(callback&&actor&&compat&&actor.id===compat.id&&nativeUser&&!holds.length,'native-correlated-session-required');
 async function assertMemberUi(timeoutMs){
  const until=Date.now()+timeoutMs;
  for(;;){
   await tail;requireCorrelatedSession();
   // Reauthentication can render the cached dashboard before the fresh owned row arrives.
   const member=ownMember;
   if(member?.id===actor.id){
    const d=await page.evaluate(memberDom);
    requireCorrelatedSession();
    if(member===ownMember&&d.dashboardVisible&&d.authHidden&&d.username===member.username){uiPassed=true;return{memberProfilePassed:true,approvedInvestorUiPassed:false};}
   }
   if(Date.now()>=until)throw Error('positive-owned-member-ui-required');
   await new Promise(r=>setTimeout(r,100));
  }
 }
 return{
  async drain(){await tail;},
  async prepareAccountChoice(){await tail;need(uiPassed&&nativeUser&&actor&&compat&&callback&&!holds.length&&accountChoiceReauths===0&&!logoutArmed,'account-choice-current-session-required');accountChoiceReauths++;adminRpc=false;adminName=false;adminRosterCount=null;adminUiVerified=false;adminEmptyObserved=false;flow=null;callback=false;compat=null;ownMember=null;investor=null;updates=null;nativeUser=false;uiPassed=false;contentPassed=false;},
  async prepareLogout(context){await tail;need(callback&&actor&&compat&&actor.id===compat.id&&!holds.length&&!logoutArmed,'logout-current-observed-session-required');if(context)durableLogout=await prepareDurableLogoutCapture(context,page,TARGET.stage+'/api/auth/logout');logoutArmed=true;durableLogout?.arm();},
  async waitIdentity(timeoutMs=600000){const until=Date.now()+timeoutMs;while(Date.now()<until){await tail;need(!holds.length,'native-observation-held');if(callback&&actor&&compat){need(actor.id===compat.id,'edge-compatibility-user-mismatch');return;}await new Promise(r=>setTimeout(r,250));}throw Error('manual-native-ceremony-timeout');},
  async waitLogout(timeoutMs=20000){const until=Date.now()+timeoutMs;while(Date.now()<until){await tail;if(logout===true&&nativeLogout)return;await new Promise(r=>setTimeout(r,200));}throw Error('ordinary-ui-logout-timeout');},
  async validateNativeLifecycle(){await tail;need(actor&&compat&&actor.id===compat.id&&!holds.length,'native-session-required');const d=await page.evaluate(nativeBridgeDom,{token:compat.token,id:actor.id,sub:actor.sub});nativeUser=d.ready&&d.tokenMatched&&d.userMatched&&d.refreshPresent;need(nativeUser,'actual-native-sdk-bridge-required');},
  stageFixtureUserId(){need(!production&&selected.audience==='member'&&finalized&&uiPassed&&nativeUser&&actor&&compat&&actor.id===compat.id&&!holds.length&&logout===true&&nativeLogout&&meNull&&sessionDenied,'stage-handoff-not-authorized');return actor.id;},
  accessKind(){return production&&(adminRpc||adminName)?'admin':eligibleInvestor(investor,updates)?'approved-investor':null;},
  async verifyAdminUi(timeoutMs=20000){need(production&&selected.audience==='investor'&&(adminRpc||adminName),'actual-admin-role-required');const until=Date.now()+timeoutMs;while(Date.now()<until){await tail;need(!holds.length,'native-observation-held');if(adminRosterCount!==null){const d=await page.evaluate(adminDom);if(d.adminProfile&&d.mainVisible&&d.heading&&d.rosterVisible&&(adminRosterCount===0?d.empty&&d.rows===0:d.rows===adminRosterCount)){adminUiVerified=true;return{investorAccessKind:'admin',adminPrivateUiVerified:true,rosterRowCountMatched:true};}}await new Promise(r=>setTimeout(r,100));}throw Error('actual-private-admin-ui-required');},
  async assertUi(memberTimeoutMs=0){if(selected.audience==='member')return assertMemberUi(memberTimeoutMs);await tail;requireCorrelatedSession();const d=await page.evaluate(investorDom);if(production&&(adminRpc||adminName)){need(adminUiVerified&&d.profileReady&&d.mainVisible&&d.isAdmin&&d.status==='active','actual-private-admin-ui-required');uiPassed=true;return{memberProfilePassed:false,approvedInvestorUiPassed:false,investorPrivateUiPassed:true,investorAccessKind:'admin'};}need(d.profileReady&&d.mainVisible&&!d.isAdmin&&eligibleInvestor(investor,updates)&&d.status===investor.status&&d.tier===investor.tier,'positive-approved-investor-required');uiPassed=true;return{memberProfilePassed:false,approvedInvestorUiPassed:true,...(production?{investorPrivateUiPassed:true,investorAccessKind:'approved-investor'}:{})};},
  async readPositiveUpdate(){await tail;const admin=production&&(adminRpc||adminName);if(admin&&Array.isArray(updates)&&updates.length===0){need(adminUiVerified&&await page.evaluate(publishedEmptyDom),'actual-empty-published-ui-required');adminEmptyObserved=true;return{publishedApiReadVerified:true,publishedBodyVerified:false,publishedEmptyStateVerified:true,exactReturnedPublishedBodyMatched:false,nonadminTierBoundaryClaimed:false};}need(admin?adminUiVerified&&Array.isArray(updates)&&updates.length>0&&updates.every(u=>typeof u.id==='string'&&typeof u.body_html==='string'&&u.body_html.trim()&&Object.hasOwn(ranks,u.visibility_tier)):eligibleInvestor(investor,updates),'positive-investor-content-required');const row=page.locator('.inv-update-row').filter({has:page.locator('.inv-update-expand-btn')}).first();await row.locator('.inv-update-expand-btn').click({timeout:15000});const actual=await row.getAttribute('data-id'),expected=updates.find(u=>u.id===actual);need(expected,'positive-update-row-mismatch');await row.locator('.inv-update-body').waitFor({state:'visible',timeout:15000});const d=await page.evaluate(publishedBodyDom,{id:actual,html:expected.body_html});need(d.sameRow&&d.exactRenderedHtml&&d.visible&&d.nonemptyVisibleText,'published-update-exact-visible-body-required');contentPassed=true;return{publishedUpdateVisible:true,exactReturnedPublishedBodyMatched:true,returnedContentWithinObservedTier:!admin,...(admin?{publishedApiReadVerified:true,publishedBodyVerified:true,nonadminTierBoundaryClaimed:false}:{}),crossTierDenial:'unverified'};},
  async logoutEvidence(context){await tail;const cookies=await context.cookies(TARGET.stage);return{edgeProviderLogoutObserved:logout===true,nativeLocalLogoutObserved:nativeLogout,meNullObserved:meNull,session401Observed:sessionDenied,stageCookieAbsent:!cookies.some(c=>c.name===TARGET.sessionCookie),durableIdentityDisposition:'retain-normal-provisioning-and-owned-activity',nativeDatabaseSessionDeletion:'not-observed-by-this-ui-harness'};},
  async confirmLoggedOut(request,context){await tail;need(logout===true&&nativeLogout&&!(await context.cookies(TARGET.stage)).some(c=>c.name===TARGET.sessionCookie),'normal-logout-before-anonymous-probes');const m=await request.get(TARGET.stage+'/api/auth/me',{timeout:10000,failOnStatusCode:false}),s=await request.get(TARGET.stage+'/api/auth/session',{timeout:10000,failOnStatusCode:false});const mb=await m.body(),sb=await s.body();need(mb.length<=131072&&sb.length<=131072,'logout-read-size-bound');let mj,sj;try{mj=JSON.parse(mb);sj=JSON.parse(sb);}catch{throw Error('logout-read-json');}meNull=m.status()===200&&mj.identity===null;sessionDenied=s.status()===401&&sj.code==='not_authenticated';need(meNull&&sessionDenied,'anonymous-after-logout-required');},
  project(){return{samePageCallbackObserved:callback,edgeCompatibilityIdentityMatched:!!actor&&!!compat&&actor.id===compat.id,nativeSdkBridgeObserved:nativeUser,accountChoiceReauths,nativeIssuanceServerRequestsObserved:false,subjectDigest:actor?hash(actor.sub):null,compatibilityUserDigest:actor?hash(actor.id):null,holdReasons:[...holds],observedResponses:seen,rawIdentifiersInProjection:false,signatureCryptographicallyVerifiedByHarness:false};},
  async finalize(){detach();await tail;stopped=true;need(!holds.length&&callback&&actor&&compat&&actor.id===compat.id&&nativeUser&&uiPassed&&(selected.audience!=='investor'||contentPassed||production&&(adminRpc||adminName)&&adminUiVerified&&adminEmptyObserved)&&logout===true&&nativeLogout&&meNull&&sessionDenied,'final-selected-observation-incomplete');if(pairCapability){const p=pairCapabilities.get(pairCapability);need(p&&selected.intent==='signin'&&p.cases.length<2&&selected.audience===['member','investor'][p.cases.length],'native-pair-case-order');const identity={sub:actor.sub,id:actor.id};if(p.first)need(p.first.sub===identity.sub&&p.first.id===identity.id,'native-pair-different-account');else p.first=identity;p.cases.push(selected.audience);}finalized=true;return true;},
  dispose(){stopped=true;detach();void durableLogout?.close();durableLogout=null;flow=null;actor=null;compat=null;ownMember=null;investor=null;updates=null;salt.fill(0);}
 };
}

// Separate fixed phase exports; callers never supply an origin or target.
export function attachSelectedObserver(page,selected,pairCapability=null){return attachFixedObserver(page,selected,pairCapability,TARGET);}
export function attachProductionObserver(page,selected,pairCapability=null){return attachFixedObserver(page,selected,pairCapability,PRODUCTION_TARGET);}

export function adminDom(){const visible=e=>!!e&&!e.hidden&&getComputedStyle(e).display!=='none'&&getComputedStyle(e).visibility!=='hidden'&&e.getClientRects().length>0;const roster=document.querySelector('#rosterTable'),heading=document.querySelector('.inv-header h1');return{adminProfile:window.VSInvestorProfile?.is_admin===true,mainVisible:visible(document.querySelector('#investor-main')),heading:visible(heading)&&heading.textContent.trim()==='Investor Admin',rosterVisible:visible(roster),rows:document.querySelectorAll('#rosterTable tbody tr').length,empty:roster?.querySelector('.inv-empty')?.textContent?.trim()==='No investors added yet.'};}
export function publishedEmptyDom(){const e=document.querySelector('#updatesList .inv-empty p');return !!e&&getComputedStyle(e).display!=='none'&&e.getClientRects().length>0&&e.textContent.trim()==='No published updates match this category.';}
