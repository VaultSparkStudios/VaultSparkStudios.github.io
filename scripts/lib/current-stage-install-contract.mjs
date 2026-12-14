// Current installation contract. Import is inert; historical contracts stay separate.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';
export const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
export const PREFIX='.cache/S419/current-stage-install/';
export const DESCRIPTOR=PREFIX+'EXECUTION_DESCRIPTOR.json';
export const WORKER_VERSION='d7429155-5f3a-4041-9d30-5ec2b3f1d419';
export const WORKER='vaultspark-security-headers-staging';
export const ROUTES=Object.freeze(['/','/studio/','/membership/']);
export const BRACKET_KEYS=Object.freeze(['sourceCommit','workerVersionId','workerResourcesSha256','stageManifestSha256','fullInventorySha256','backendSourceClosureSha256','migrationReceiptSha256','stableBracketSha256']);
export const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
export const canonical=v=>JSON.stringify(v,(_,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.entries(x).sort(([a],[b])=>a.localeCompare(b))):x);
export const digest=v=>hash(Buffer.from(canonical(v)));
export const need=(v,c)=>{if(!v)throw Error('current-stage-install:'+c);};
export function exact(v,keys,c){need(v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).sort().join('|')===[...keys].sort().join('|'),c);}
export function readOwned(file,max=16777216){let base=ROOT;const ops='../vaultspark-studio-ops/scripts/';if(typeof file==='string'&&file.startsWith(ops)){base=path.resolve(ROOT,'../vaultspark-studio-ops');file='scripts/'+file.slice(ops.length);}need(typeof file==='string'&&!path.isAbsolute(file)&&!file.includes('\\')&&file.split('/').every(x=>x&&x!=='.'&&x!=='..'),'owned-path');let p=base;for(const part of file.split('/')){p=path.join(p,part);const s=fs.lstatSync(p);need(!s.isSymbolicLink(),'parent-link');}const s=fs.lstatSync(p);need(s.isFile()&&s.nlink===1&&s.size<=max,'regular-single-link-bounded');const fd=fs.openSync(p,'r');try{const opened=fs.fstatSync(fd);need(opened.dev===s.dev&&opened.ino===s.ino&&opened.size===s.size,'file-open-drift');const b=fs.readFileSync(fd),after=fs.lstatSync(p);need(b.length===s.size&&after.dev===s.dev&&after.ino===s.ino&&after.mtimeMs===s.mtimeMs&&after.ctimeMs===s.ctimeMs,'file-read-drift');return b;}finally{fs.closeSync(fd);}}
export function ref(file,max){const b=readOwned(file,max);return{file,sha256:hash(b),bytes:b.length};}
export function readRef(r,max){exact(r,['file','sha256','bytes'],'file-ref');const b=readOwned(r.file,max);need(hash(b)===r.sha256&&b.length===r.bytes,'reference-drift');return b;}
export function writeExclusive(file,value){need((file.startsWith(PREFIX)||file==='.cache/S419/current-stage-runtime/INSTALLATION_BINDING.json')&&!file.includes('..'),'fixed-output');let current=ROOT;for(const part of file.split('/').slice(0,-1)){current=path.join(current,part);if(!fs.existsSync(current))fs.mkdirSync(current,{mode:0o700});need(fs.lstatSync(current).isDirectory()&&!fs.lstatSync(current).isSymbolicLink(),'output-parent');}fs.writeFileSync(path.join(ROOT,file),Buffer.isBuffer(value)?value:JSON.stringify(value,null,2)+'\n',{flag:'wx',mode:0o600});return ref(file,536870912);}
export function assertBracket(v){exact(v,BRACKET_KEYS,'bracket-fields');need(/^[a-f0-9]{40}$/.test(v.sourceCommit)&&v.workerVersionId===WORKER_VERSION,'bracket-source-worker');for(const k of BRACKET_KEYS.filter(k=>k!=='sourceCommit'&&k!=='workerVersionId'))need(/^[a-f0-9]{64}$/.test(v[k]),'bracket-hash');return v;}
function validateOperationalLock(lock) {
  exact(lock, ['sessionId', 'sha256'], 'operational-lock-fields');
  need(Number.isSafeInteger(lock.sessionId) && lock.sessionId > 420, 'operational-lock-successor-session');
  need(typeof lock.sha256 === 'string' && /^[a-f0-9]{64}$/.test(lock.sha256), 'operational-lock-hash');
}

export function assertCurrentInstallLock(descriptor, rawLock) {
  const sessions = [...rawLock.toString('utf8').matchAll(/^session_id:[ \t]*([1-9]\d*)[ \t]*\r?$/gm)];
  const actualSession = sessions.length === 1 ? Number(sessions[0][1]) : null;
  if (descriptor.schemaVersion === 1) {
    need(actualSession === 420, 'current-operational-lock-S420-before-mutation');
    return { sessionId: 420, sha256: hash(rawLock) };
  }
  need(descriptor.schemaVersion === 2, 'descriptor-scope');
  const expected = descriptor.operationalLock;
  validateOperationalLock(expected);
  need(actualSession === expected.sessionId && hash(rawLock) === expected.sha256, 'independently-reviewed-operational-lock-drift');
  return expected;
}
export function tarToolLinksAllowed(file,nlink,platform=process.platform){return nlink===1||(platform==='win32'&&nlink===2&&file.toLowerCase()===path.win32.normalize('C:/WINDOWS/system32/tar.exe').toLowerCase());}
export function assertSourceRows(rows){need(Array.isArray(rows)&&rows.length>0&&rows.length<=1024,'source-row-count');let prior='';for(const r of rows){exact(r,['file','sha256','bytes'],'source-row');need(r.file>prior,'source-sorted-unique');prior=r.file;readRef(r);}for(const f of ['contract','readback','producer','runtime','observer','http','production'])need(rows.some(r=>r.file==='scripts/lib/current-stage-install-'+f+'.mjs'),'required-install-source');for(const f of ['observer','controls','browser-runtime','launcher','factory','callback-boundaries','contract','entry'])need(rows.some(r=>r.file==='scripts/lib/current-stage-native-'+f+'.mjs'),'required-native-source');for(const file of [PREFIX+'current-host-readback.py','scripts/deploy-staging.mjs','scripts/lib/staging-archive-retention.mjs','../vaultspark-studio-ops/scripts/lib/cf-deploy.mjs','../vaultspark-studio-ops/scripts/lib/hetzner-ssh.mjs'])need(rows.some(r=>r.file===file),'required-actual-readback-deployment-source');return rows;}
export function validateDescriptor(d) {
  const successor = d?.schemaVersion === 2;
  const refs = ['backendProof', 'backendPlan', 'backendIndependent', 'predecessorNativeReceipt', 'migrationReceipt', 'roleReceipt', 'workerQualification', 'workerActivation'];
  exact(d, ['schemaVersion', 'scope', 'session', 'sourceCommit', 'sourceRows', 'browserRuntime', 'tar', ...refs, ...(successor ? ['operationalLock'] : [])], 'descriptor-fields');
  need((d.schemaVersion === 1 || successor) && d.scope === 's419-current-install-execution-v1' && d.session === 419 && /^[a-f0-9]{40}$/.test(d.sourceCommit), 'descriptor-scope');
  if (successor) validateOperationalLock(d.operationalLock);
  assertSourceRows(d.sourceRows);
  for (const key of refs) readRef(d[key]);
  need(d.migrationReceipt.file === '.cache/S419/stage-admission-migration/PLAN-1796734188642.json.RESULT.json' && d.migrationReceipt.sha256 === '5ffac65132fe4303330f6c46cbd4f06ffb63d04d2e057d098aa28369f68b9d8e', 'actual-canonical-stage-migration');
  need(d.roleReceipt.file === '.cache/S419/PORTAL_STAGE_DATA_ROLE_CUTOVER_VERIFIED.json' && d.roleReceipt.sha256 === '6fb5e038c923fcb6f4add36e148ed9757170e7c50417a769f716a7edbbd62462', 'actual-stage-role-plane');
  need(d.workerActivation.file === '.cache/S419/auth-worker-successor-v2/ACTIVATION_RESULT.json' && d.workerActivation.sha256 === '1649ab0301fe2fce55fa00153a4efe7a73529b77e34337342b31843e89c33998', 'actual-worker-activation');
  const roles = JSON.parse(readRef(d.roleReceipt));
  const minimumExpiry = Date.now() + 600000;
  need(roles.inputs.anon.role === 'anon' && roles.inputs.service.role === 'service_role' && Date.parse(roles.inputs.anon.expiresAt) > minimumExpiry && Date.parse(roles.inputs.service.expiresAt) > minimumExpiry, 'actual-stage-roles-unexpired');
  exact(d.tar, ['file', 'sha256'], 'tar-pin');
  need(path.isAbsolute(d.tar.file) && /^[a-f0-9]{64}$/.test(d.tar.sha256), 'tar-pin-shape');
  const stat = fs.lstatSync(d.tar.file);
  need(stat.isFile() && !stat.isSymbolicLink() && tarToolLinksAllowed(d.tar.file, stat.nlink) && stat.size <= 67108864 && fs.realpathSync(d.tar.file) === d.tar.file && hash(fs.readFileSync(d.tar.file)) === d.tar.sha256, 'tar-runtime-drift');
  return d;
}
export function readDescriptor(expected){need(process.execArgv.length===0,'node-runtime-override');for(const key of ['NODE_OPTIONS','NODE_PATH','VAULTSPARK_FAST_NODE','VAULTSPARK_SECRETS_DIR_OVERRIDE','STUDIO_OPS_SECRETS_DIR'])need(!process.env[key],'runtime-environment-override');need(/^[a-f0-9]{64}$/.test(expected),'explicit-descriptor-hash');const b=readOwned(DESCRIPTOR);need(hash(b)===expected,'descriptor-hash');return validateDescriptor(JSON.parse(b));}
