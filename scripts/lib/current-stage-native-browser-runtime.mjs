// Two fixed installed package roots only. Import is inert; no install or browser IO.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {createRequire} from 'node:module';
const ROOTS=Object.freeze(['node_modules/playwright','node_modules/playwright-core']);
const PREFIX='scripts/lib/';
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const need=(v,c)=>{if(!v)throw Error('native-runtime-'+c);};
function safe(root,file){need(typeof file==='string'&&!path.isAbsolute(file)&&!file.includes('\\')&&file.split('/').every(x=>x&&x!=='.'&&x!=='..'),'path');let full=root;need(!fs.lstatSync(root).isSymbolicLink(),'root-link');for(const p of file.split('/')){full=path.join(full,p);if(fs.existsSync(full))need(!fs.lstatSync(full).isSymbolicLink(),'link');}return full;}
export function installedPlaywrightInventory(root){
 const rows=[];let total=0;
 function walk(file){const full=safe(root,file),st=fs.lstatSync(full);need(!st.isSymbolicLink()&&!(st.fileAttributes&1024),'package-link');
  if(st.isDirectory()){for(const e of fs.readdirSync(full))walk(file+'/'+e);return;}
  need(st.isFile()&&st.nlink===1&&st.size<=16777216&&rows.length<4096,'package-file-bound');total+=st.size;need(total<=134217728,'package-total-bound');const raw=fs.readFileSync(full);need(raw.length===st.size,'package-size');rows.push({file,bytes:raw.length,sha256:sha(raw)});
 }
 ROOTS.forEach(walk);rows.sort((a,b)=>a.file<b.file?-1:a.file>b.file?1:0);
 return{schemaVersion:1,roots:[...ROOTS],fileCount:rows.length,byteCount:total,rows};
}
export function assertPlaywrightResolution(root){
 const owner=safe(root,'node_modules'),playwright=safe(root,'node_modules/playwright/index.js'),core=safe(root,'node_modules/playwright-core/index.js');
 for(const[from,specifier,expected]of[[path.join(root,PREFIX+'current-stage-native-factory.mjs'),'playwright',playwright],[path.join(root,PREFIX+'current-stage-native-launcher.mjs'),'playwright',playwright],[path.join(root,'scripts/verify-provider-journey.mjs'),'playwright',playwright],[safe(root,'node_modules/playwright/index.mjs'),'playwright-core',core]]){
  const require=createRequire(from),paths=require.resolve.paths(specifier);need(Array.isArray(paths)&&paths.includes(owner),'owning-package-lookup');
  for(const nearer of paths.slice(0,paths.indexOf(owner))){safe(root,path.relative(root,nearer).split(path.sep).join('/'));let st;try{st=fs.lstatSync(nearer);}catch(e){if(e.code!=='ENOENT')throw e;}need(!st,'nearer-package-root');}
  need(require.resolve(specifier)===expected,'package-resolution');
 }
 return true;
}
export function assertInstalledPlaywright(root,expected){
 need(expected&&Object.keys(expected).sort().join('|')==='byteCount|fileCount|roots|rows|schemaVersion'&&expected.schemaVersion===1
  &&JSON.stringify(expected.roots)===JSON.stringify(ROOTS)&&Number.isSafeInteger(expected.fileCount)&&expected.fileCount>0&&expected.fileCount<=4096
  &&Number.isSafeInteger(expected.byteCount)&&expected.byteCount>0&&expected.byteCount<=134217728&&Array.isArray(expected.rows)&&expected.rows.length===expected.fileCount,'expected-inventory-shape');
 assertPlaywrightResolution(root);const actual=installedPlaywrightInventory(root);
 need(JSON.stringify(actual)===JSON.stringify(expected),'package-inventory-drift');return true;
}
/** Runtime-only projection: no stage receipts, namespace, actor or outcome facts. */
export function assertProtectedBrowserRuntime(root,binding,channel){
 need(['chrome','msedge'].includes(channel),'explicit-pinned-browser-required');
 need(process.execArgv.length===0,'node-exec-override');
 for(const key of ['NODE_OPTIONS','NODE_PATH','DEBUG','PWDEBUG','SELENIUM_REMOTE_URL','PW_TEST_CONNECT_WS_ENDPOINT','PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH','VAULTSPARK_FAST_NODE','VAULTSPARK_SECRETS_DIR_OVERRIDE','STUDIO_OPS_SECRETS_DIR'])need(!process.env[key],'environment-override');
 const node=binding?.node;
 need(node&&process.version===node.version&&fs.realpathSync(process.execPath)===node.path&&sha(fs.readFileSync(process.execPath))===node.sha256,'node-runtime-drift');
 const pin=binding?.browserChannels?.[channel];
 need(pin&&typeof pin.file==='string'&&/^[a-f0-9]{64}$/.test(pin.sha256),'browser-pin');
 const st=fs.lstatSync(pin.file);
 need(st.isFile()&&!st.isSymbolicLink()&&st.nlink===1&&st.size<=16777216&&fs.realpathSync(pin.file)===pin.file&&sha(fs.readFileSync(pin.file))===pin.sha256,'browser-runtime-drift');
 assertInstalledPlaywright(root,binding.playwrightRuntime);
 return Object.freeze({executablePath:pin.file,sha256:pin.sha256});
}
