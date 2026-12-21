// Explicit opt-in only. A fresh isolated visible window for manual provider
// sign-in, without profile, CDP or token import.
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {assertProtectedBrowserRuntime,assertInstalledPlaywright} from './current-stage-native-browser-runtime.mjs';
import {launchOptions} from './current-stage-native-launcher.mjs';
import {openManualTotpSignin,providerReturnBinding} from './current-stage-native-entry.mjs';
import {PRODUCTION_PROVIDER,fixedProvider} from './current-stage-native-provider.mjs';
const need=(v,c)=>{if(!v)throw Error('current-stage-native:'+c);};
export const MANUAL_PASSKEY_READINESS='existing-authorized-manual-passkey';
export const MANUAL_TOTP_READINESS='existing-authorized-manual-totp';
export const MANUAL_PASSKEY_TIMEOUT_MS=600000;
const MANUAL_TOTP_TIMEOUT_MS=600000;
export function ceremonyMode(actorReadiness){
 if(actorReadiness===undefined||actorReadiness==='existing-authorized-actor')return 'headless-totp';
 if(actorReadiness===MANUAL_TOTP_READINESS)return 'headed-manual-totp';
 need(actorReadiness===MANUAL_PASSKEY_READINESS,'explicit-actor-readiness');return 'headed-manual-passkey';
}
export function manualPasskeyLaunchOptions(pin,actorReadiness){
 need(actorReadiness===MANUAL_PASSKEY_READINESS,'manual-passkey-opt-in-required');
 return{...launchOptions(pin),headless:false};
}
export function manualSigninLaunchOptions(pin,actorReadiness){
 need([MANUAL_PASSKEY_READINESS,MANUAL_TOTP_READINESS].includes(actorReadiness),'manual-signin-opt-in-required');
 return{...launchOptions(pin),headless:false};
}
export async function launchManualSigninBrowser(root,binding,channel,actorReadiness){
 need([MANUAL_PASSKEY_READINESS,MANUAL_TOTP_READINESS].includes(actorReadiness),'manual-signin-opt-in-required');
 const pin=assertProtectedBrowserRuntime(root,binding,channel);
 const{chromium}=await import(pathToFileURL(path.join(root,'node_modules/playwright/index.mjs')).href);
 const browser=await chromium.launch(manualSigninLaunchOptions(pin,actorReadiness));
 try{const context=await browser.newContext({acceptDownloads:false,ignoreHTTPSErrors:false});
  return{browser,context,verifyRuntime:()=>{assertProtectedBrowserRuntime(root,binding,channel);assertInstalledPlaywright(root,binding.playwrightRuntime);}};
 }catch(error){await browser.close();throw error;}
}
export async function launchManualPasskeyBrowser(root,binding,channel,actorReadiness){
 need(actorReadiness===MANUAL_PASSKEY_READINESS,'manual-passkey-opt-in-required');
 return launchManualSigninBrowser(root,binding,channel,actorReadiness);
}
/** Observation only: no click/fill, no stdin, no OS-dialog automation. */
export async function waitForManualPasskey(page,observer,audience,phase,provider=PRODUCTION_PROVIDER){
 need(['member','investor'].includes(audience)&&['initial','account-choice'].includes(phase),'manual-passkey-phase');fixedProvider(provider);
 await page.waitForURL(u=>u.origin===provider&&['/auth','/auth/signin'].includes(u.pathname),{waitUntil:'domcontentloaded',timeout:MANUAL_PASSKEY_TIMEOUT_MS});
 const u=new URL(page.url());need(u.pathname!=='/auth'||u.searchParams.get('screen')==='signin','manual-passkey-signin-screen');providerReturnBinding(u.href,provider);
 const methods=page.locator('[data-action="login-discoverable"],[data-action="login-passkey"],[data-action="login-otherdevice"]');
 let visible=false;for(let i=0;i<await methods.count();i++)if(await methods.nth(i).isVisible())visible=true;
 need(visible,'manual-passkey-provider-ui-required');
 process.stdout.write(JSON.stringify({scope:'s419-manual-passkey-ready-v1',audience,phase,ceremonyMode:'headed-manual-passkey',window:'fresh-isolated-owned-test',interaction:'user-provider-and-OS-UI-only',timeoutSeconds:600})+'\n');
 // The existing observer requires real RP callback + SDK/compat identities and
 // keeps original actor binding during deliberately armed reauthentication.
 await observer.waitIdentity(MANUAL_PASSKEY_TIMEOUT_MS);
}

export async function waitForManualTotp(page,observer,audience,phase,provider=PRODUCTION_PROVIDER){
 need(['member','investor'].includes(audience)&&['initial','account-choice'].includes(phase),'manual-totp-phase');
 const MANUAL_TOTP_SUBMIT=fixedProvider(provider)+'/auth/totp/signin';
 const boundDocument=await openManualTotpSignin(page,provider);
 const mainFrame=page.mainFrame();
 const submitted=new WeakSet();
 function observeSubmit(request){
  if(request.url()!==MANUAL_TOTP_SUBMIT||request.method()!=='POST')return;
  let frame;
  try{frame=request.frame();}catch{return;}
  if(frame===mainFrame&&frame.url()===boundDocument)submitted.add(request);
 }
 // A response only proves the manual method when it belongs to the request
 // emitted by the bound main-frame form. The user submits in the browser.
 page.on('request',observeSubmit);
 try{
  const observed=Promise.all([
   page.waitForResponse(response=>response.url()===MANUAL_TOTP_SUBMIT&&response.status()===200&&submitted.has(response.request()),{timeout:MANUAL_TOTP_TIMEOUT_MS}),
   observer.waitIdentity(MANUAL_TOTP_TIMEOUT_MS),
  ]);
  process.stdout.write(JSON.stringify({scope:'s419-manual-totp-ready-v1',audience,phase,ceremonyMode:'headed-manual-totp',window:'fresh-isolated-owned-test',interaction:'user-provider-UI-only',timeoutSeconds:600})+'\n');
  await observed;
 }finally{page.off('request',observeSubmit);}
}
