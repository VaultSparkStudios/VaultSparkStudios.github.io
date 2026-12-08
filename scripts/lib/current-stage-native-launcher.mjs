// Headless, fresh context only. No profiles, storageState, cookies, credential
// injection, remote CDP, callback adapter or arbitrary launch options.
import path from 'node:path';import {pathToFileURL} from 'node:url';
import {assertProtectedBrowserRuntime,assertInstalledPlaywright} from './current-stage-native-browser-runtime.mjs';
const need=(v,c)=>{if(!v)throw Error('current-stage-native:'+c);};
export function launchOptions(pin){
 need(pin&&typeof pin.executablePath==='string'&&/^[a-f0-9]{64}$/.test(pin.sha256),'pinned-browser-required');
 const env={};for(const k of ['SystemRoot','WINDIR','PATH','TEMP','TMP','USERPROFILE','APPDATA','LOCALAPPDATA','PROGRAMFILES','PROGRAMFILES(X86)','PROGRAMDATA'])if(process.env[k])env[k]=process.env[k];
 return {executablePath:pin.executablePath,headless:true,timeout:30000,env};
}
export async function launchCurrentBrowser(root,binding,channel){
 const pin=assertProtectedBrowserRuntime(root,binding,channel);
 const {chromium}=await import(pathToFileURL(path.join(root,'node_modules/playwright/index.mjs')).href);
 const browser=await chromium.launch(launchOptions(pin));
 try{
  const context=await browser.newContext({acceptDownloads:false,ignoreHTTPSErrors:false});
  return {browser,context,verifyRuntime:()=>{assertProtectedBrowserRuntime(root,binding,channel);assertInstalledPlaywright(root,binding.playwrightRuntime);}};
 }catch(error){await browser.close();throw error;}
}
