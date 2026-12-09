// Explicit opt-in only. A fresh isolated visible window; the USER performs the
// normal provider/Windows passkey interaction. No profile, CDP or token import.
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {assertProtectedBrowserRuntime,assertInstalledPlaywright} from './current-stage-native-browser-runtime.mjs';
import {launchOptions} from './current-stage-native-launcher.mjs';
import {providerReturnBinding} from './current-stage-native-entry.mjs';
const need=(v,c)=>{if(!v)throw Error('current-stage-native:'+c);};
export const MANUAL_PASSKEY_READINESS='existing-authorized-manual-passkey';
export const MANUAL_PASSKEY_TIMEOUT_MS=600000;
export function ceremonyMode(actorReadiness){
 if(actorReadiness===undefined||actorReadiness==='existing-authorized-actor')return 'headless-totp';
 need(actorReadiness===MANUAL_PASSKEY_READINESS,'explicit-actor-readiness');return 'headed-manual-passkey';
}
export function manualPasskeyLaunchOptions(pin,actorReadiness){
 need(actorReadiness===MANUAL_PASSKEY_READINESS,'manual-passkey-opt-in-required');
 return{...launchOptions(pin),headless:false};
}
export async function launchManualPasskeyBrowser(root,binding,channel,actorReadiness){
 need(actorReadiness===MANUAL_PASSKEY_READINESS,'manual-passkey-opt-in-required');
 const pin=assertProtectedBrowserRuntime(root,binding,channel);
 const{chromium}=await import(pathToFileURL(path.join(root,'node_modules/playwright/index.mjs')).href);
 const browser=await chromium.launch(manualPasskeyLaunchOptions(pin,actorReadiness));
 try{const context=await browser.newContext({acceptDownloads:false,ignoreHTTPSErrors:false});
  return{browser,context,verifyRuntime:()=>{assertProtectedBrowserRuntime(root,binding,channel);assertInstalledPlaywright(root,binding.playwrightRuntime);}};
 }catch(error){await browser.close();throw error;}
}
/** Observation only: no click/fill, no stdin, no OS-dialog automation. */
export async function waitForManualPasskey(page,observer,audience,phase){
 need(['member','investor'].includes(audience)&&['initial','account-choice'].includes(phase),'manual-passkey-phase');
 await page.waitForURL(u=>u.origin==='https://obeliskgate.com'&&['/auth','/auth/signin'].includes(u.pathname),{waitUntil:'domcontentloaded',timeout:MANUAL_PASSKEY_TIMEOUT_MS});
 const u=new URL(page.url());need(u.pathname!=='/auth'||u.searchParams.get('screen')==='signin','manual-passkey-signin-screen');providerReturnBinding(u.href);
 const methods=page.locator('[data-action="login-discoverable"],[data-action="login-passkey"],[data-action="login-otherdevice"]');
 let visible=false;for(let i=0;i<await methods.count();i++)if(await methods.nth(i).isVisible())visible=true;
 need(visible,'manual-passkey-provider-ui-required');
 process.stdout.write(JSON.stringify({scope:'s419-manual-passkey-ready-v1',audience,phase,ceremonyMode:'headed-manual-passkey',window:'fresh-isolated-owned-test',interaction:'user-provider-and-OS-UI-only',timeoutSeconds:600})+'\n');
 // The existing observer requires real RP callback + SDK/compat identities and
 // keeps original actor binding during deliberately armed reauthentication.
 await observer.waitIdentity(MANUAL_PASSKEY_TIMEOUT_MS);
}
