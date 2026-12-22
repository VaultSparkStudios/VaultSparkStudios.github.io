// Private fixed-stage callback-context boundaries only; import/default call inert.
import {STAGE_PROVIDER} from './current-stage-native-provider.mjs';
export const FIXED=Object.freeze({stage:'https://website.staging.vaultsparkstudios.com',issuer:STAGE_PROVIDER,client:'vaultsparkstudios-website',callback:'https://website.staging.vaultsparkstudios.com/auth/callback',flowCookie:'vs_obelisk_flow_staging',portalCookie:'vs_portal_session_staging',workerVersion:'ec643bf4-eaec-4a4c-be46-caf755a25ac0'});
// Independent literal expectations from current errorReturnPath + affected unit contract.
export const CASES=Object.freeze([
 {name:'member-signin',audience:'member',intent:'signin',returnTo:'/vault-member/#profile',entry:'/vault-member/',hash:'#login'},
 {name:'member-signup',audience:'member',intent:'signup',returnTo:'/vault-member/#profile',entry:'/vault-member/',hash:'#register'},
 {name:'investor-signin',audience:'investor',intent:'signin',returnTo:'/investor-portal/profile/#account',entry:'/investor-portal/login/',hash:''},
 {name:'investor-signup',audience:'investor',intent:'signup',returnTo:'/investor-portal/profile/#account',entry:'/investor-portal/login/',hash:''},
]);
const need=(v,code)=>{if(!v)throw Error(code);};
export function stageUrl(value){const u=new URL(value,FIXED.stage);need(u.origin===FIXED.stage&&!u.username&&!u.password&&u.protocol==='https:'&&u.port==='','owned-stage-URL-required');return u;}
function cookies(response){const h=response.headers;return typeof h.getSetCookie==='function'?h.getSetCookie():h.get('set-cookie')?[h.get('set-cookie')]:[];}
function cookieParts(response){
 const rows=cookies(response);
 // Never inspect/use/logout an unexpected portal session: check existence/emptiness only.
 for(const row of rows){const p=row.match(new RegExp('(?:^|,\\s*)'+FIXED.portalCookie+'=([^;]*)'));need(!p||p[1]==='','unexpected-nonempty-portal-cookie');}
 return rows;
}
function ownedFlowCookie(rows){
 const found=rows.filter(r=>r.startsWith(FIXED.flowCookie+'='));need(found.length===1,'missing-or-duplicate-flow-cookie');
 const row=found[0],value=row.slice(FIXED.flowCookie.length+1).split(';')[0];
 need(/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]{43}$/.test(value),'flow-cookie-shape');
 need(/;\s*Path=\/(?:;|$)/i.test(row)&&/;\s*Secure(?:;|$)/i.test(row)&&/;\s*HttpOnly(?:;|$)/i.test(row)&&/;\s*SameSite=Lax(?:;|$)/i.test(row)&&/;\s*Max-Age=600(?:;|$)/i.test(row),'flow-cookie-attributes');
 return value;
}
function clearsFlow(response){return cookieParts(response).some(r=>r.startsWith(FIXED.flowCookie+'=;')&&/;\s*Max-Age=0(?:;|$)/i.test(r));}
function returned(response,expected){
 need(response.status===302,'callback-status');need(response.headers.get('cache-control')==='no-store','callback-cache');
 const destination=stageUrl(response.headers.get('location')||'');
 const pairs=[...destination.searchParams];
 if(expected.denied){need(destination.pathname==='/sign-in/'&&destination.hash===''&&pairs.length===1&&destination.searchParams.get('auth_error')==='state_invalid','tampered-context-not-denied');}
 else need(destination.pathname===expected.entry&&destination.hash===expected.hash&&pairs.length===3&&destination.searchParams.get('auth_error')==='provider_denied'&&destination.searchParams.get('next')===expected.returnTo&&destination.searchParams.get('auth_intent')===expected.intent&&!destination.searchParams.has('auth_detail'),'signed-context-fields-changed');
 need(clearsFlow(response),'flow-cookie-not-cleared');
}
export async function probeCallbackContext({execute=false,fetchImpl=globalThis.fetch,journal=()=>{},includeAnonymous=true,requestCap=16}={}){
 if(!execute)return {scope:'callback-context-boundaries-only',executed:false,requestCount:0,authenticatedAcceptance:false};
 need(typeof fetchImpl==='function'&&typeof journal==='function'&&Number.isSafeInteger(requestCap)&&requestCap>=0&&requestCap<=16,'bounded-probe-admission');
 const flows=[],observations=[],holds=[];let count=0;const started=Date.now();
 const safeHold=code=>{if(!holds.includes(code))holds.push(code);};
 async function request(url,{cookie=null,operation,slot}={}){
  const u=stageUrl(url);need(['/login','/auth/callback','/api/auth/me'].includes(u.pathname),'fixed-route-only');
  need(count<requestCap,'request-cap');need(Date.now()-started<180000,'probe-time-bound');
  if(u.pathname==='/auth/callback')need(u.searchParams.get('error')==='access_denied'&&!u.searchParams.has('code'),'provider-error-only-callback');
  const headers={'User-Agent':'S415-owned-callback-context-boundary','Accept':'application/json'};
  if(cookie){need(u.pathname==='/auth/callback'&&/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]{43}$/.test(cookie),'flow-cookie-only');headers.Cookie=FIXED.flowCookie+'='+cookie;}
  // Journal before every request, including temporary Durable Object-writing login/callback.
  journal({sequence:count+1,operation,slot:slot??null});count++;
  const response=await fetchImpl(u.href,{method:'GET',redirect:'manual',credentials:'omit',headers,signal:AbortSignal.timeout(10000)});
  need(response&&response.redirected!==true,'redirect-was-followed');if(u.pathname!=='/api/auth/me'&&response.body)await response.body.cancel();cookieParts(response);return response;
 }
 async function start(c,slot){
  need(flows.length<6,'flow-cap');const f={slot,case:c,state:null,cookie:null,loginRequestIssued:false,cleanupAttempted:false,cleanupVerified:false};flows.push(f);
  const u=stageUrl('/login');u.searchParams.set('intent',c.intent);u.searchParams.set('return',c.returnTo);
  let response;const before=count;try{response=await request(u,{operation:'owned-login-start',slot});}finally{f.loginRequestIssued=count>before;}need(response.status===302,'login-status');
  const authorization=new URL(response.headers.get('location')||'');
  // Inspect provider Location only; it is NEVER followed/requested.
  need(authorization.origin===FIXED.issuer&&authorization.protocol==='https:'&&!authorization.username&&!authorization.password&&authorization.searchParams.get('response_type')==='code'&&authorization.searchParams.get('client_id')===FIXED.client&&authorization.searchParams.get('redirect_uri')===FIXED.callback&&authorization.searchParams.get('scope')==='openid email profile offline_access'&&authorization.searchParams.get('login_hint')===c.intent&&authorization.searchParams.get('code_challenge_method')==='S256','authorize-contract');
  const state=authorization.searchParams.get('state');need(/^[A-Za-z0-9_-]{43}$/.test(state||'')&&/^[A-Za-z0-9_-]{43}$/.test(authorization.searchParams.get('nonce')||'')&&/^[A-Za-z0-9_-]{43}$/.test(authorization.searchParams.get('code_challenge')||''),'authorize-shape');
  f.state=state;f.cookie=ownedFlowCookie(cookieParts(response));
  let context;try{context=JSON.parse(Buffer.from(f.cookie.split('.')[0],'base64url').toString('utf8'));}catch{throw Error('flow-context-json');}
  need(context.version===2&&context.state===state&&context.returnTo===c.returnTo&&context.audience===c.audience&&context.intent===c.intent&&Number.isFinite(context.createdAt),'own-flow-context-mismatch');return f;
 }
 function callbackUrl(f,state=f.state){const u=stageUrl('/auth/callback');u.searchParams.set('state',state);u.searchParams.set('error','access_denied');
  // Hostile callback fields must never replace the signed source context.
  u.searchParams.set('return','/investor-portal/admin/');u.searchParams.set('next','//callback-context.invalid/');u.searchParams.set('audience',f.case.audience==='member'?'investor':'member');u.searchParams.set('intent',f.case.intent==='signup'?'signin':'signup');return u;}
 async function clean(f){
  if(f.cleanupAttempted||!f.state||!f.cookie)return;
  f.cleanupAttempted=true;
  const response=await request(callbackUrl(f),{cookie:f.cookie,operation:'owned-provider-error-callback-cleanup',slot:f.slot});returned(response,f.case);f.cleanupVerified=true;
 }
 async function anon(label){const response=await request(stageUrl('/api/auth/me'),{operation:label});need(response.status===200,'anonymous-me-status');
  // Bounded body; no session cookie/Authorization is ever sent.
  const reader=response.body?.getReader();let text='',size=0;if(reader)for(;;){const r=await reader.read();if(r.done)break;size+=r.value.length;need(size<=4096,'anonymous-body-bound');text+=new TextDecoder().decode(r.value);}
  let body;try{body=JSON.parse(text);}catch{throw Error('anonymous-json');}need(body?.ok===true&&body.identity===null,'anonymous-identity-not-null');observations.push({case:label,status:200,passed:true});}
 try{
  if(includeAnonymous)await anon('anonymous-before');
  for(let i=0;i<4;i++){const f=await start(CASES[i],i+1);await clean(f);observations.push({case:CASES[i].name,status:302,passed:true});}
  for(const [kind,c] of [['cookie-byte-tamper',CASES[1]],['state-mismatch',CASES[2]]]){
   const f=await start(c,flows.length+1);
   const dot=f.cookie.lastIndexOf('.')+1;
   const changed=kind==='cookie-byte-tamper'?f.cookie.slice(0,dot)+(f.cookie[dot]==='A'?'B':'A')+f.cookie.slice(dot+1):f.cookie;
   const state=kind==='state-mismatch'?(f.state[0]==='A'?'B':'A')+f.state.slice(1):f.state;
   const response=await request(callbackUrl(f,state),{cookie:changed,operation:kind,slot:f.slot});returned(response,{denied:true});
   observations.push({case:kind,status:302,passed:true});await clean(f);
  }
  if(includeAnonymous)await anon('anonymous-after');
 }catch{safeHold('bounded-context-case-failed');}
 finally{
  for(const f of flows)if(!f.cleanupAttempted&&f.state&&f.cookie){try{await clean(f);}catch{safeHold('owned-flow-cleanup-unverified');}}
 }
 const residual=flows.filter(f=>f.loginRequestIssued&&!f.cleanupVerified).map(f=>({slot:f.slot,cleanupAttempted:f.cleanupAttempted,disposition:'owned-temporary-flow-may-remain-until-normal-600-second-Durable-Object-TTL'}));
 if(residual.length)safeHold('temporary-flow-TTL-residual-unverified');
 const passed=holds.length===0&&observations.length===(includeAnonymous?8:6)&&flows.length===6;
 // No state/nonce/verifier/code/cookie/provider URL/native ID/PII/raw errors persist.
 for(const f of flows){f.state=null;f.cookie=null;}
 return {schemaVersion:1,scope:'callback-context-negative-and-recovery-boundaries-only',executed:true,passed,requestCount:count,flowCount:flows.length,loginRequestsIssued:flows.filter(f=>f.loginRequestIssued).length,observations,holdReasons:holds,temporaryFlowMutationExpectedByPinnedSource:true,temporaryFlowWritesMeasured:false,temporaryFlowTtlSeconds:600,ownedCallbackCleanupVerified:flows.filter(f=>f.cleanupVerified).length,residuals:residual,rawKvOperationsIssued:0,providerRedirectsFollowed:0,codeExchangeRequested:false,providerActorCreated:false,applicationWritesIssued:false,databaseMutationsMeasured:false,authenticatedAcceptance:false,signupSuccessVerified:false,signinSuccessVerified:false,providerPasswordResetRequiredByThisProbe:false,providerRefreshRequiredByThisProbe:false};
}
