// Current source-owned supplement to the S416-derived real-session observer.
// Imports/calls do not launch a browser. Caller-provided Page is not native proof;
// only a future source-pinned factory may admit execution of these observations.
import {followProviderAccountSwitch,openManualTotpSignin} from './current-stage-native-entry.mjs';
import {STAGE_PROVIDER,PRODUCTION_PROVIDER,fixedProvider} from './current-stage-native-provider.mjs';
const need=(v,c)=>{if(!v)throw Error('current-controls:'+c);};
export const STAGE='https://website.staging.vaultsparkstudios.com';
export const PRODUCTION='https://vaultsparkstudios.com';
export function assertControls(s){
 need(s?.sdkSessionPresent===true&&s.identityMatches===true,'genuine-sdk-identity');
 need(s.chipVisible===true&&s.menuVisible===true&&s.guestControlsVisible===false,'signed-in-controls');
 need(['MEMBER','SPARKED','ETERNAL'].includes(s.badge),'verified-tier-not-pending');
 need(s.dropdownSignoutVisible===true&&s.anotherAccountLinkValid===true,'changed-menu-actions');return s;
}
export function assertProbe(p,badge){
 // Paid cap0 responses are deliberately INCOMPLETE, even though source ordering
 // suggests eligibility was checked. Do not reopen budgets or move handler code.
 need(!(p?.status===503&&p.code==='ai_request_limit_unavailable'),'ask-limiter-unavailable');
 need(p?.status!==503,'paused-probe-incomplete');
 need(p?.access?.authenticated===true,'backend-authentication-unproved');
 need(['free','vault_member','vault_sparked','vault_sparked_pro'].includes(p.access.planKey),'backend-tier-unresolved');
 const expected=p.access.planKey==='vault_sparked_pro'?'ETERNAL':p.access.planKey==='vault_sparked'?'SPARKED':'MEMBER';
 need(expected===badge,'backend-ui-tier-mismatch');
 need(expected==='MEMBER'?p.status===403&&p.code==='membership_required'&&p.access.isSparked===false:p.status===200&&p.probe===true&&p.access.isSparked===true,'exact-probe-branch');
 return {authenticatedBackendObserved:true,tierMatched:true,proofSource:'ask-ignis-no-inference-probe',askProbeSucceeded:true,modelGenerationRequested:false};
}
export function assertBackendRecognition(ask,eternal,badge){
 const paid=['SPARKED','ETERNAL'].includes(badge),paused=ask?.status===503&&['global_pause','cap_exceeded'].includes(ask.code);
 if(!paid||!paused)return assertProbe(ask,badge);
 need(eternal?.endpoint==='eternal-intelligence','separate-eternal-probe-required');
 if(badge==='ETERNAL')need(eternal.status===200&&eternal.ok===true&&eternal.probe===true&&eternal.access?.authenticated===true&&eternal.access.planKey==='vault_sparked_pro'&&eternal.access.isPro===true,'actual-eternal-pro-probe-required');
 else need(eternal.status===403&&eternal.code==='eternal_required'&&eternal.planKey==='vault_sparked','actual-auth-gated-sparked-denial-required');
 return {authenticatedBackendObserved:true,tierMatched:true,proofSource:badge==='ETERNAL'?'eternal-intelligence-no-inference-probe':'eternal-intelligence-source-bound-auth-gated-denial',authenticationEvidence:badge==='ETERNAL'?'authenticated-access-payload':'actual-auth-before-eternal-required-branch',askProbeSucceeded:false,askAvailability:'paused-unavailable',askStatus:ask.status,askCode:ask.code,eternalStatus:eternal.status,eternalAvailability:badge==='ETERNAL'?'probe-access-verified':'tier-denied-as-expected',modelGenerationRequested:false};
}
export async function controlsDom(){
 const bounded=async p=>{let t;try{return await Promise.race([p,new Promise((_,reject)=>{t=setTimeout(()=>reject(Error('account-observation-timeout')),15000);})]);}finally{clearTimeout(t);}};
 const visible=e=>!!e&&!e.hidden&&getComputedStyle(e).display!=='none'&&getComputedStyle(e).visibility!=='hidden'&&e.getClientRects().length>0;
 const sb=window.VSSupabase,session=(await bounded(sb?.auth?.getSession()))?.data?.session;
 const chip=document.querySelector('.vs-account-chip'),menu=document.querySelector('.vs-account-menu');
 const email=menu?.querySelector('.vs-account-menu__email')?.textContent?.trim();
 const member=session?.user?.id?await bounded(sb.from('vault_members').select('username').eq('id',session.user.id).maybeSingle()):null;
 const name=member?.data?.username||session?.user?.user_metadata?.display_name||session?.user?.user_metadata?.username||(session?.user?.email||'').split('@')[0];
 const identityMatches=!!name&&!member?.error&&menu?.querySelector('.vs-account-menu__name')?.textContent?.trim()===name&&(session.user.email?email===session.user.email:!email);
 const other=[...(menu?.querySelectorAll('a')||[])].find(a=>a.textContent.trim()==='Use another Obelisk account');
 const u=other?new URL(other.href):null,ret=u?.searchParams.get('return');
 const guest=[...document.querySelectorAll('.nav-right a,.site-header .nav-end a,.inv-nav-actions a,.inv-entry-mast a,#auth-view #obelisk-sign-in,#auth-view #obelisk-create-account')].filter(a=>/^(Sign in|Create account|Create your free account|Sign in to the Vault|Join the Vault)$/i.test(a.textContent.trim()));
 return {sdkSessionPresent:!!session?.access_token&&!!session?.user?.id,identityMatches,chipVisible:visible(chip),menuVisible:visible(menu),guestControlsVisible:guest.some(visible),badge:chip?.querySelector('.vs-account-chip__tier')?.textContent?.trim()||null,dropdownSignoutVisible:visible(menu?.querySelector('[data-vs-signout]')),anotherAccountLinkValid:u?.origin===location.origin&&u?.pathname==='/login'&&u?.searchParams.get('intent')==='signin'&&typeof ret==='string'&&ret.startsWith('/')&&!ret.startsWith('//')};
}
export async function sdkProbeDom(requestDeadlineEpochMs=Number.MAX_SAFE_INTEGER){
 // Playwright serializes this function into the page. Both attempts and the
 // backoff share one budget, capped by the existing production request window.
 const attemptMs=20000,minimumWaitMs=5000;
 const deadline=Math.min(requestDeadlineEpochMs,Date.now()+2*attemptMs+minimumWaitMs);
 const bounded=async (until,run)=>{
  const remaining=until-Date.now();
  if(!(remaining>0))throw Error('sdk-probe-timeout');
  let timer;
  try{
   const value=await Promise.race([run(),new Promise((_,reject)=>{
    timer=setTimeout(()=>reject(Error('sdk-probe-timeout')),remaining);
   })]);
   if(Date.now()>=until)throw Error('sdk-probe-timeout');
   return value;
  }finally{clearTimeout(timer);}
 };
 const sb=window.VSSupabase,subject=window.VSObeliskIdentity?.sub;
 let firstUser;
 const requireSameSubject=()=>{
  const live=window.VSObeliskIdentity;
  if(window.VSSupabase!==sb||typeof subject!=='string'||!subject||live?.sub!==subject||
     live.supabaseUserId!==firstUser)throw Error('actual-sdk-session-required');
 };
 for(let attempt=0;attempt<2;attempt++){
  const until=Math.min(deadline,Date.now()+attemptMs);
  const auth=await bounded(until,()=>sb?.auth?.getSession());
  const session=auth?.data?.session,id=session?.user?.id;
  if(auth?.error||window.VSSupabase!==sb||!session?.access_token||typeof id!=='string'||!id||
     session.user.is_anonymous===true||(attempt===1&&id!==firstUser))throw Error('actual-sdk-session-required');
  if(attempt===0)firstUser=id;
  else requireSameSubject();
  // The SDK supplies its current session. Never replay a sign-in, pass a
  // token, request generation, or export identifiers from the page.
  const {data,error}=await bounded(until,()=>sb.functions.invoke('ask-ignis',{body:{probe:true}}));
  const response=error?.context;
  const received=Number.isInteger(response?.status)&&typeof response?.text==='function';
  const status=received?response.status:error?null:200;
  let sdkError=['FunctionsHttpError','FunctionsFetchError','FunctionsRelayError'].includes(error?.name)?error.name:null,b=data;
  if(received){
   const raw=await bounded(until,()=>response.text());
   if(raw.length>65536)throw Error('probe-response-bound');
   try{b=JSON.parse(raw);}catch{sdkError='invalid-json';b=null;}
  }
  if(attempt===1)requireSameSubject();
  if(attempt===0&&status===503&&sdkError==='FunctionsHttpError'&&b?.code==='ai_request_limit_unavailable'){
   // Cross-origin responses may hide Retry-After. The limiter specifies five
   // seconds. Never shorten a longer visible delay or guess a malformed one.
   const header=response.headers?.get?.('retry-after')??'5';
   const delay=Math.max(minimumWaitMs,Number(header)*1000);
   if(/^\d+$/.test(header)&&delay<deadline-Date.now()){
    requireSameSubject();
    await bounded(deadline,()=>new Promise(resolve=>setTimeout(resolve,delay)));
    continue;
   }
  }
  return {status,sdkError,stageDispatcherHeaderVisible:!!response?.headers?.get?.('x-vss-stage-worker'),code:['membership_required','global_pause','cap_exceeded','auth_required','membership_unavailable','rate_limited','ai_request_limit_unavailable'].includes(b?.code)?b.code:null,probe:b?.probe===true,access:b?.access?{authenticated:b.access.authenticated===true,planKey:['free','vault_member','vault_sparked','vault_sparked_pro'].includes(b.access.planKey)?b.access.planKey:null,isSparked:b.access.isSparked===true}:null};
 }
}
export async function eternalProbeDom(){
 const bounded=async p=>{let t;try{return await Promise.race([p,new Promise((_,reject)=>{t=setTimeout(()=>reject(Error('eternal-probe-timeout')),15000);})]);}finally{clearTimeout(t);}};
 const sb=window.VSSupabase,session=(await bounded(sb?.auth?.getSession()))?.data?.session;if(!session?.access_token||!session?.user?.id)throw Error('actual-sdk-session-required');
 const {data,error}=await bounded(sb.functions.invoke('eternal-intelligence',{body:{probe:true}}));let status=error?.context?.status||200,b=data;
 if(error?.context){const raw=await bounded(error.context.text());if(raw.length>65536)throw Error('eternal-probe-response-bound');try{b=JSON.parse(raw);}catch{throw Error('eternal-probe-json');}}
 return {endpoint:'eternal-intelligence',status,ok:b?.ok===true,probe:b?.probe===true,code:['eternal_required','auth_required','membership_unavailable'].includes(b?.code)?b.code:null,planKey:['free','vault_sparked','vault_sparked_pro'].includes(b?.planKey)?b.planKey:null,access:b?.access?{authenticated:b.access.authenticated===true,planKey:['free','vault_sparked','vault_sparked_pro'].includes(b.access.planKey)?b.access.planKey:null,isPro:b.access.isPro===true}:null};
}
async function checkControlsAndProbeAt(page,origin,requestDeadlineEpochMs){
 need(new URL(page.url()).origin===origin,'fixed-origin');
 await page.waitForFunction(()=>['MEMBER','SPARKED','ETERNAL'].includes(document.querySelector('.vs-account-chip__tier')?.textContent?.trim()),null,{timeout:20000});
 await page.locator('.vs-account-chip').click();
 const controls=assertControls(await page.evaluate(controlsDom));
 const ask=await page.evaluate(sdkProbeDom,requestDeadlineEpochMs),fallback=['SPARKED','ETERNAL'].includes(controls.badge)&&ask.status===503&&['global_pause','cap_exceeded'].includes(ask.code);
 const eternal=fallback?await page.evaluate(eternalProbeDom):null;
 try{return {controls,probe:assertBackendRecognition(ask,eternal,controls.badge)};}
 catch(error){
  error.probeDiagnostics={ask,eternal};
  throw error;
 }
}
async function dropdownLogoutAt(page,observer,context,origin){
 need(new URL(page.url()).origin===origin,'fixed-origin');
 if(await page.locator('.vs-account-chip').getAttribute('aria-expanded')!=='true')await page.locator('.vs-account-chip').click();
 await observer.prepareLogout(context);
 await page.locator('.vs-account-menu [data-vs-signout]').click();
 await observer.waitLogout();await observer.confirmLoggedOut(context.request,context);
 const r=await observer.logoutEvidence(context);
 for(const k of ['edgeProviderLogoutObserved','nativeLocalLogoutObserved','stageCookieAbsent','meNullObserved','session401Observed'])need(r[k]===true,'ordinary-'+k);
 return {newDropdownSignoutUsed:true,providerAndNativeCleanupObserved:true,edgeProviderLogoutObserved:true,nativeLocalLogoutObserved:true,stageCookieAbsent:true,meNullObserved:true,session401Observed:true};
}
export function assertAccountChoice(s,mode='headless-totp',provider=PRODUCTION_PROVIDER){
 need(['headless-totp','headed-manual-passkey','headed-manual-totp'].includes(mode),'account-choice-ceremony-mode');
 need(s?.providerOrigin===fixedProvider(provider)&&s.normalSigninIntent===true,'provider-signin-contract');
 need(s.explicitAccountChoiceVisible===true,'actual-account-choice-unproved');
 if(mode==='headed-manual-passkey')need(s.visiblePasskeyChoice===true&&s.editableProviderIdentifier===true,'manual-passkey-account-choice-unproved');
 if(mode==='headed-manual-totp')need(s.visibleTotpChoice===true&&s.editableProviderIdentifier===true,'manual-totp-account-choice-unproved');
 return {providerJourneyObserved:true,accountChoiceObserved:true,rememberedSwitcherClaimed:false,universalGameProfileClaimed:false};
}
export function providerChoiceDom(){
 const visible=e=>!!e&&!e.disabled&&!e.readOnly&&!e.hidden&&e.getAttribute?.('aria-disabled')!=='true'&&getComputedStyle(e).display!=='none'&&getComputedStyle(e).visibility!=='hidden'&&e.getClientRects().length>0;
 const editableProviderIdentifier=visible(document.querySelector('[data-user]'));
 const visiblePasskeyChoice=[...document.querySelectorAll('[data-action="login-discoverable"],[data-action="login-passkey"],[data-action="login-otherdevice"]')].some(visible);
 const visibleTotpChoice=visible(document.querySelector('[data-totp]'))&&visible(document.querySelector('[data-action="totp-signin"]'));
 const knownProviderForm=editableProviderIdentifier&&[...document.querySelectorAll('[data-action="totp-signin"],[data-action="login-passkey"]')].some(visible);
 const identifier=knownProviderForm||[...document.querySelectorAll('input[autocomplete="username"],input[type="email"]')].some(e=>visible(e)&&!!e.form&&[...e.form.querySelectorAll('button,input[type="submit"]')].some(b=>visible(b)&&/^(Sign in|Log in|Continue|Next)$/i.test((b.textContent||b.value||'').trim())));
 // A switch LINK is navigation, not proof that the account can be selected.
 return {providerOrigin:location.origin,explicitAccountChoiceVisible:identifier,editableProviderIdentifier,visiblePasskeyChoice,visibleTotpChoice,kind:identifier?'editable-provider-identifier':null};
}
async function observeAccountChoiceAt(page,observer,origin,mode='headless-totp',provider){
 fixedProvider(provider);
 need(['headless-totp','headed-manual-passkey','headed-manual-totp'].includes(mode),'account-choice-ceremony-mode');
 need(new URL(page.url()).origin===origin,'fixed-origin');
 if(await page.locator('.vs-account-chip').getAttribute('aria-expanded')!=='true')await page.locator('.vs-account-chip').click();
 const link=page.locator('.vs-account-menu a').filter({hasText:'Use another Obelisk account'});
 const href=await link.getAttribute('href'),u=new URL(href,origin);
 need(u.origin===origin&&u.pathname==='/login'&&u.searchParams.get('intent')==='signin','another-account-link');
 // A distinct, deliberately armed reauthentication phase; the observer retains
 // the original actor and rejects a changed subject. No remembered account list.
 await observer.prepareAccountChoice();await link.click();
 await page.waitForURL(u=>u.origin===provider,{timeout:20000});
 if(mode==='headed-manual-totp')await openManualTotpSignin(page,provider);
 else{
  await followProviderAccountSwitch(page,provider);
  const methods=page.locator('details.obx-more-methods');if(await methods.count()&&await methods.getAttribute('open')===null)await methods.locator('summary').click();
  await page.waitForFunction(()=>{
   const visible=e=>!!e&&!e.disabled&&!e.readOnly&&getComputedStyle(e).display!=='none'&&e.getClientRects().length>0;
   return [...document.querySelectorAll('input[autocomplete="username"],input[type="email"]')].some(visible);
  },null,{timeout:15000});
 }
 const observed=await page.evaluate(providerChoiceDom);await observer.drain();
 need(observer.project().holdReasons.length===0,'provider-authorization-held');
 return {...assertAccountChoice({...observed,normalSigninIntent:true},mode,provider),kind:observed.kind};
}

export const checkControlsAndProbe=page=>checkControlsAndProbeAt(page,STAGE);
export const checkProductionControlsAndProbe=(page,requestDeadlineEpochMs)=>checkControlsAndProbeAt(page,PRODUCTION,requestDeadlineEpochMs);
export const dropdownLogout=(page,observer,context)=>dropdownLogoutAt(page,observer,context,STAGE);
export const productionDropdownLogout=(page,observer,context)=>dropdownLogoutAt(page,observer,context,PRODUCTION);
export const observeAccountChoice=(page,observer,mode)=>observeAccountChoiceAt(page,observer,STAGE,mode,STAGE_PROVIDER);
export const observeProductionAccountChoice=(page,observer,mode)=>observeAccountChoiceAt(page,observer,PRODUCTION,mode,PRODUCTION_PROVIDER);
