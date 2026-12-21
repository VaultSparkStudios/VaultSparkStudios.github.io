// Ordinary provider UI entry only. Raw account/code are held in memory for one
// submission, never returned, journaled, logged, emailed or written to disk.
import {PRODUCTION_PROVIDER,STAGE_PROVIDER,fixedProvider} from './current-stage-native-provider.mjs';
const need=(v,c)=>{if(!v)throw Error('current-stage-native:'+c);};
export function validateTotpEnvelope(v){
 need(v&&Object.keys(v).sort().join('|')==='accountName|code'&&typeof v.accountName==='string'&&/^[A-Za-z0-9_.@-]{1,128}$/.test(v.accountName)&&typeof v.code==='string'&&/^[0-9]{6}$/.test(v.code),'one-use-totp-input-shape');return v;
}
export function providerReturnBinding(value,provider=PRODUCTION_PROVIDER){
 const u=new URL(value);need(u.origin===fixedProvider(provider)&&!u.username&&!u.password&&!u.hash,'provider-origin');
 need(['/auth/signin','/auth/totp-signin','/auth'].includes(u.pathname),'provider-signin-screen');
 const ret=u.searchParams.get('return');need(typeof ret==='string','provider-return-required');const r=new URL(ret,u.origin);
 need(r.origin===u.origin&&r.pathname==='/auth/authorize/complete'&&!r.username&&!r.password&&!r.hash&&[...r.searchParams.keys()].join('|')==='req'&&/^[A-Za-z0-9_-]{8,256}$/.test(r.searchParams.get('req')||''),'provider-owned-return');
 return r.href;
}
const SWITCH_LABELS=['Use a different account','Not you? Sign in with a different account','Use another account','Choose an account','Switch account','Sign in with another account'];
export function validateProviderSwitch(currentUrl,href,completionAction=null,provider=PRODUCTION_PROVIDER){
 const current=new URL(currentUrl);need(current.origin===fixedProvider(provider),'provider-origin');
 let binding;try{binding=providerReturnBinding(currentUrl,provider);}catch{if(completionAction){const a=new URL(completionAction,current.origin);binding=providerReturnBinding(current.origin+'/auth?return='+encodeURIComponent(a.href),provider);}else throw Error('current-stage-native:provider-return-required');}
 const next=new URL(href,current.origin);need(next.origin===current.origin&&!next.username&&!next.password&&!next.hash&&['/auth','/auth/signin'].includes(next.pathname),'provider-switch-origin-path');
 need(next.pathname!=='/auth'||next.searchParams.get('screen')==='signin','provider-switch-signin');
 need([...next.searchParams.keys()].every(k=>['screen','switch','project','return','popup'].includes(k))&&(!next.searchParams.has('switch')||next.searchParams.get('switch')==='1'),'provider-switch-fields');
 need(providerReturnBinding(next.href,provider)===binding,'provider-switch-return-drift');return {binding,href:next.href};
}
export function providerSwitchDom(){
 const labels=['Use a different account','Not you? Sign in with a different account','Use another account','Choose an account','Switch account','Sign in with another account'];
 const visible=e=>!!e&&!e.hidden&&getComputedStyle(e).display!=='none'&&e.getClientRects().length>0;
 const a=[...document.querySelectorAll('a[href]')].find(a=>visible(a)&&labels.includes(a.textContent.trim()));
 const form=[...document.querySelectorAll('form[action]')].find(f=>{try{const u=new URL(f.action,location.origin);return u.origin===location.origin&&u.pathname==='/auth/authorize/complete';}catch{return false;}});
 return a?{label:a.textContent.trim(),href:a.getAttribute('href'),completionAction:form?.action||null}:null;
}
export async function followProviderAccountSwitch(page,provider=PRODUCTION_PROVIDER){
 fixedProvider(provider);
 const s=await page.evaluate(providerSwitchDom);if(!s)return {switched:false};need(SWITCH_LABELS.includes(s.label),'provider-switch-label');
 const approved=validateProviderSwitch(page.url(),s.href,s.completionAction,provider);
 await page.getByRole('link',{name:s.label,exact:true}).click();
 await page.waitForURL(u=>u.origin===provider&&['/auth','/auth/signin'].includes(u.pathname),{timeout:15000});
 need(providerReturnBinding(page.url(),provider)===approved.binding,'provider-switch-return-drift');return {switched:true};
}
let pending=false;
async function readProtectedInput(validate,stream=process.stdin){
 need(!pending&&stream.isTTY!==true,'protected-pipe-required');pending=true;
 try{return await new Promise((resolve,reject)=>{
  // Allow time to switch to the authenticator and reply. The provider still
  // checks code freshness and one-time use when the ordinary form submits it.
  let bytes=Buffer.alloc(0),done=false;const timer=setTimeout(()=>finish(Error('current-stage-native:one-use-code-timeout')),600000);
  function finish(error,value){if(done)return;done=true;clearTimeout(timer);stream.off('data',data);stream.off('end',end);stream.off('error',fail);stream.pause();bytes.fill(0);error?reject(error):resolve(value);}
  function data(chunk){const next=Buffer.from(chunk);if(bytes.length+next.length>2048)return finish(Error('current-stage-native:one-use-code-bound'));bytes=Buffer.concat([bytes,next]);if(!bytes.includes(10))return;let value;try{const text=bytes.toString('utf8');need(text.trim().split(/\r?\n/).length===1,'one-input-per-prompt');value=validate(JSON.parse(text));}catch{finish(Error('current-stage-native:one-use-code-invalid'));return;}finish(null,value);}
  function end(){finish(Error('current-stage-native:one-use-code-channel-closed'));}function fail(){finish(Error('current-stage-native:one-use-code-channel-error'));}
  stream.on('data',data);stream.once('end',end);stream.once('error',fail);stream.resume();
 });}finally{pending=false;}
}
export async function readOneTimeTotp(stream=process.stdin){return readProtectedInput(validateTotpEnvelope,stream);}
function isTotpSigninPage(url,provider=PRODUCTION_PROVIDER){
 return url.origin===fixedProvider(provider)&&(url.pathname==='/auth/totp-signin'||url.pathname==='/auth'&&url.searchParams.get('screen')==='totp-signin');
}
export function isOrdinaryTotpSubmit(response,provider=PRODUCTION_PROVIDER){
 const url=new URL(response.url());
 return url.origin===fixedProvider(provider)&&url.pathname==='/auth/totp/signin'&&response.request().method()==='POST';
}
async function openOrdinaryTotpForm(page,provider){
 const binding=providerReturnBinding(page.url(),provider);
 const method=page.locator('[data-action="goto-totp"]');
 if(!isTotpSigninPage(new URL(page.url()),provider)&&await method.count()){
  const details=page.locator('details.obx-more-methods');if(await details.count()&&await details.getAttribute('open')===null)await details.locator('summary').click();
  await method.waitFor({state:'visible',timeout:15000});
  await Promise.all([page.waitForURL(url=>isTotpSigninPage(url,provider),{waitUntil:'domcontentloaded',timeout:30000}),method.click()]);
 }
 await page.locator('[data-user]').waitFor({state:'visible',timeout:15000});
 await page.locator('[data-totp]').waitFor({state:'visible',timeout:15000});
 await page.locator('[data-action="totp-signin"]').waitFor({state:'visible',timeout:15000});
 need(providerReturnBinding(page.url(),provider)===binding,'provider-return-drift');
 need(isTotpSigninPage(new URL(page.url()),provider),'trusted-totp-form-required');
 return binding;
}
export async function continueOrdinaryTotp(page,provider,rp){
 fixedProvider(provider);need(rp==='https://website.staging.vaultsparkstudios.com'&&provider===STAGE_PROVIDER||rp==='https://vaultsparkstudios.com'&&provider===PRODUCTION_PROVIDER,'provider-rp-pair');
 // Auto-completed real provider SSO may already have returned to the exact RP;
 // its identity is still verified independently by the native observer.
 if(new URL(page.url()).origin===rp)return {inputSubmitted:false};
 const binding=await openOrdinaryTotpForm(page,provider);
 let input;try{
  process.stdout.write(JSON.stringify({scope:'current-stage-provider-totp',ready:true,oneUse:true,rawAuthMaterialLogged:false})+'\n');
  input=await readOneTimeTotp();need(providerReturnBinding(page.url(),provider)===binding,'provider-return-drift');
  await page.locator('[data-user]').fill(input.accountName);await page.locator('[data-totp]').fill(input.code);
  const [response]=await Promise.all([page.waitForResponse(r=>isOrdinaryTotpSubmit(r,provider),{timeout:30000}),page.locator('[data-action="totp-signin"]').click()]);
  // Only status leaves the provider page; its returned provider session token
  // stays browser-owned and is never copied into this Node process.
  need(response.status()===200,'provider-totp-http-'+response.status());return {inputSubmitted:true};
 }finally{if(input){input.accountName='';input.code='';}}
}
export function validateMethodEnvelope(v){need(v&&Object.keys(v).join('|')==='method'&&['totp','email'].includes(v.method),'ordinary-method-required');return v;}
export function validateEmailEnvelope(v){
 need(v&&Object.keys(v).sort().join('|')==='email|existingVerifiedEmail|sendAuthorized'&&typeof v.email==='string'&&v.email.length<=254&&/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(v.email)&&v.existingVerifiedEmail===true&&v.sendAuthorized===true,'existing-email-send-authorization-required');return v;
}
export function validateMagicLink(value,binding,project,provider=PRODUCTION_PROVIDER){
 need(typeof value==='string'&&value.length<=2048,'provider-magic-link-bound');const u=new URL(value);
 need(u.origin===fixedProvider(provider)&&u.pathname==='/auth/magic'&&!u.username&&!u.password&&!u.hash,'provider-magic-origin-path');
 need([...u.searchParams.keys()].every(k=>['token','return','project'].includes(k))&&['token','return','project'].every(k=>u.searchParams.getAll(k).length<=1)&&/^[A-Za-z0-9_-]{43}$/.test(u.searchParams.get('token')||''),'provider-magic-query');
 need(u.searchParams.get('return')===binding&&(u.searchParams.get('project')||'')===(project||''),'provider-magic-return-binding');return u.href;
}
export async function continueOrdinaryEmail(page,provider=PRODUCTION_PROVIDER){
 const binding=providerReturnBinding(page.url(),provider),project=new URL(page.url()).searchParams.get('project')||'';
 await page.locator('[data-email]').waitFor({state:'visible',timeout:15000});await page.locator('[data-action="magic-link"]').waitFor({state:'visible',timeout:15000});
 let input,delivered;try{
  process.stdout.write(JSON.stringify({scope:'current-stage-provider-email-send',ready:true,oneUse:true,explicitSendAuthorizationRequired:true,rawAuthMaterialLogged:false})+'\n');
  input=await readProtectedInput(validateEmailEnvelope);need(providerReturnBinding(page.url(),provider)===binding,'provider-return-drift');
  await page.locator('[data-email]').fill(input.email);
  const [response]=await Promise.all([page.waitForResponse(r=>new URL(r.url()).origin===provider&&new URL(r.url()).pathname==='/auth/magic/request'&&r.request().method()==='POST',{timeout:30000}),page.locator('[data-action="magic-link"]').click()]);
  need(response.status()===200,'ordinary-email-request-refused');const raw=await response.body();need(raw.length<=16384,'ordinary-email-response-bound');need(JSON.parse(raw.toString('utf8')).ok===true,'ordinary-email-request-refused');
  const ownBrowser=await page.evaluate(()=>{try{return typeof localStorage.getItem('obelisk-pkce')==='string'&&localStorage.getItem('obelisk-pkce').length>=16&&typeof localStorage.getItem('obelisk-device-nonce')==='string'&&localStorage.getItem('obelisk-device-nonce').length>=16;}catch{return false;}});need(ownBrowser,'same-browser-email-binding-required');
  process.stdout.write(JSON.stringify({scope:'current-stage-provider-email-link',ready:true,oneUse:true,unconsumedLinkRequired:true,rawAuthMaterialLogged:false})+'\n');
  delivered=await readProtectedInput(v=>{need(v&&Object.keys(v).sort().join('|')==='emailLink|unconsumed'&&v.unconsumed===true,'unconsumed-email-link-required');validateMagicLink(v.emailLink,binding,project,provider);return v;});
  need(providerReturnBinding(page.url(),provider)===binding,'provider-return-drift');
  // Navigate normally in the SAME requesting browser. The provider's own code
  // consumes the link using its retained verifier/device nonce; no SDK setter.
  await page.goto(validateMagicLink(delivered.emailLink,binding,project,provider),{waitUntil:'domcontentloaded',timeout:30000});return {inputSubmitted:true};
 }finally{if(input)input.email='';if(delivered)delivered.emailLink='';}
}
async function prepareProviderSigninAt(page,rp,provider){
 fixedProvider(provider);
 // A click can finish before its cross-origin document commits. Wait for the
 // real provider document and its rendered screen before inspecting controls.
 // Playwright treats a returned Promise as an immediate success, so the browser
 // predicate stays synchronous and the RP session is checked separately.
 const deadline=Date.now()+30000;
 for(;;){
  await page.waitForFunction(({expectedRp,expectedProvider})=>location.origin===expectedProvider||location.origin===expectedRp,{expectedRp:rp,expectedProvider:provider},{timeout:Math.max(1,deadline-Date.now())});
  if(new URL(page.url()).origin===provider)break;
  const signedIn=await page.evaluate(async()=>!!(await window.VSSupabase?.auth?.getSession())?.data?.session?.user?.id).catch(()=>false);
  if(signedIn)break;
  need(Date.now()<deadline,'provider-or-session-timeout');
  await page.waitForTimeout(250);
 }
 await page.waitForLoadState('domcontentloaded',{timeout:30000});
 if(new URL(page.url()).origin===rp)return false;
 await page.waitForFunction(()=>!!document.querySelector('[data-user], [data-action="goto-totp"], form[action*="/auth/authorize/complete"]'),null,{timeout:30000});
 await followProviderAccountSwitch(page,provider);providerReturnBinding(page.url(),provider);
 await page.waitForLoadState('domcontentloaded',{timeout:30000});
 await page.locator('[data-user], [data-action="goto-totp"]').first().waitFor({state:'attached',timeout:15000});
 return true;
}
async function continueProviderSigninAt(page,rp,provider){
 if(!await prepareProviderSigninAt(page,rp,provider))return {inputSubmitted:false};
 const methods=page.locator('details.obx-more-methods');if(await methods.count()&&await methods.getAttribute('open')===null)await methods.locator('summary').click();
 // Founder selected existing authenticator for this execution scope. Email
 // support is not selected and no message is sent by either native factory.
 return continueOrdinaryTotp(page,provider,rp);
}

export async function openManualTotpSignin(page,provider=PRODUCTION_PROVIDER){
 fixedProvider(provider);
 if(!isTotpSigninPage(new URL(page.url()),provider)){
  await page.waitForURL(url=>url.origin===provider&&['/authorize','/auth/authorize','/auth','/auth/signin','/auth/totp-signin'].includes(url.pathname),{waitUntil:'domcontentloaded',timeout:30000});
  if(!isTotpSigninPage(new URL(page.url()),provider))await prepareProviderSigninAt(page,null,provider);
 }
 const start=new URL(page.url());
 need(start.pathname==='/auth/signin'||start.pathname==='/auth'&&start.searchParams.get('screen')==='signin'||isTotpSigninPage(start,provider),'trusted-manual-signin-screen-required');
 need(start.searchParams.getAll('return').length===1,'manual-totp-single-return-required');
 const binding=await openOrdinaryTotpForm(page,provider);
 const current=new URL(page.url());
 need(current.searchParams.getAll('return').length===1,'manual-totp-single-return-required');
 need(await page.locator('[data-user]').isEditable()&&await page.locator('[data-totp]').isEditable()&&await page.locator('[data-action="totp-signin"]').isEnabled(),'editable-manual-totp-form-required');
 need(page.url()===current.href&&providerReturnBinding(current.href,provider)===binding,'provider-return-drift');
 return current.href;
}

export const continueOrdinaryProviderSignin=page=>continueProviderSigninAt(page,'https://website.staging.vaultsparkstudios.com',STAGE_PROVIDER);
export const continueOrdinaryProductionSignin=page=>continueProviderSigninAt(page,'https://vaultsparkstudios.com',PRODUCTION_PROVIDER);
