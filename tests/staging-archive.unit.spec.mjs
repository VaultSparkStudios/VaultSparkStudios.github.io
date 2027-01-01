import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { spawnSync } from '../scripts/lib/safe-spawn.mjs';
import { assertArchivePath, assertArchiveSources, compareArchiveInventory, verifyStagingArchive } from '../scripts/lib/staging-archive.mjs';
import { createStagingDeployReceipt, validateStagingDeployReceipt } from '../scripts/lib/staging-deploy-receipt.mjs';
import { appendStagingDeployHistory, parseStagingDeployHistory, renderStagingDeployHistory } from '../scripts/lib/staging-deploy-history.mjs';
import { assertSummaryMatchesLedger, buildContinuitySummary, CONTINUITY_ARTIFACT_PATH } from '../scripts/lib/staging-deploy-continuity.mjs';
import { writeJsonAtomic, writeTextAtomic } from '../scripts/lib/evidence-io.mjs';

async function fixture(fn) {
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'vs-archive-'));
  try { fs.writeFileSync(path.join(root,'a.txt'),'a');fs.writeFileSync(path.join(root,'b file.txt'),'b');return await fn(root); }
  finally { fs.rmSync(root,{recursive:true,force:true}); }
}
function tar(root,names) {
  fs.writeFileSync(path.join(root,'list'),names.join('\0'));
  const r=spawnSync('tar',['-czf','candidate.tgz','--null','-T','list'],{cwd:root,encoding:'utf8',windowsHide:true});
  assert.equal(r.status,0,r.stderr);
}
test('real tar accepts exact regular files, spaces and long paths; proof is order independent',()=>fixture(async root=>{
  const long='directory-'.repeat(12);fs.mkdirSync(path.join(root,long));fs.writeFileSync(path.join(root,long,'long file.txt'),'long');
  const files=['a.txt','b file.txt',`${long}/long file.txt`];tar(root,files);
  const first=await verifyStagingArchive(root,'candidate.tgz',files);
  assert.equal(first.fileCount,3);assert.equal(first.regularFilesOnly,true);assert.match(first.inventorySha256,/^[a-f0-9]{64}$/);
  assert.deepEqual(await verifyStagingArchive(root,'candidate.tgz',[...files].reverse()),first);
}));
test('actual omitted, substituted and duplicate members fail even when counts match',()=>fixture(async root=>{
  for(const members of [['a.txt'],['a.txt','a.txt'],['b file.txt','b file.txt']]){
    tar(root,members);await assert.rejects(()=>verifyStagingArchive(root,'candidate.tgz',['a.txt','b file.txt']),/inventory|nonregular/);
  }
  fs.writeFileSync(path.join(root,'extra.txt'),'x');tar(root,['a.txt','extra.txt']);
  await assert.rejects(()=>verifyStagingArchive(root,'candidate.tgz',['a.txt','b file.txt']),/inventory/);
}));
test('corrupt and truncated archives fail before upload can be reached',()=>fixture(async root=>{
  for(const corrupt of [Buffer.from('not a gzip archive'),Buffer.from([31,139,8,0])]){
    fs.writeFileSync(path.join(root,'candidate.tgz'),corrupt);let uploaded=false;
    await assert.rejects(async()=>{await verifyStagingArchive(root,'candidate.tgz',['a.txt']);uploaded=true;},/listing failed|gzip integrity failed/);assert.equal(uploaded,false);
  }
  tar(root,['a.txt']);const bytes=fs.readFileSync(path.join(root,'candidate.tgz'));fs.writeFileSync(path.join(root,'candidate.tgz'),bytes.subarray(0,Math.floor(bytes.length/2)));
  await assert.rejects(()=>verifyStagingArchive(root,'candidate.tgz',['a.txt']),/listing failed|gzip integrity failed/);
}));
test('unsafe paths and ambiguous listing output fail closed',()=>{
  for(const name of ['../a','/a','C:/a','-a','a//b','./a','a/../b','a\nb','a\rb','a\\b','a\tb','caf\u00e9',''])assert.throws(()=>assertArchivePath(name));
  for(const names of ['a.txt','a.txt\nextra\n','./a.txt\n','a.txt\na.txt\n'])assert.throws(()=>compareArchiveInventory(['a.txt'],names,'-rw-r--r-- fixture\n'));
  assert.throws(()=>compareArchiveInventory(['a.txt'],'a.txt\n','lrwxrwxrwx fixture\n'),/nonregular/);
  assert.throws(()=>compareArchiveInventory(['a.txt'],'a.txt\n','hrw-r--r-- fixture\n'),/nonregular/);
});
test('source directories, hardlinks and junction parents are refused',()=>fixture(async root=>{
  fs.mkdirSync(path.join(root,'dir'));assert.throws(()=>assertArchiveSources(root,['dir']),/regular/);
  fs.linkSync(path.join(root,'a.txt'),path.join(root,'hard'));assert.throws(()=>assertArchiveSources(root,['a.txt']),/regular/);fs.unlinkSync(path.join(root,'hard'));
  fs.symlinkSync(root,path.join(root,'alias'),process.platform==='win32'?'junction':'dir');assert.throws(()=>assertArchiveSources(root,['alias/a.txt']),/regular/);
}));
test('archive types are checked independently of the source state',()=>fixture(async root=>{
  tar(root,['a.txt']);let calls=0;
  const run=()=>({status:0,stdout:++calls===1?'a.txt\n':'lrwxrwxrwx fixture\n'});
  await assert.rejects(()=>verifyStagingArchive(root,'candidate.tgz',['a.txt'],{run}),/nonregular/);
  const bad=()=>({status:0,error:Error('truncated'),stdout:'a.txt\n'});await assert.rejects(()=>verifyStagingArchive(root,'candidate.tgz',['a.txt'],{run:bad}),/listing failed|gzip integrity failed/);
}));
test('actual directory recursion and archive hardlinks cannot masquerade as regular entries',()=>fixture(async root=>{
  fs.mkdirSync(path.join(root,'dir'));fs.writeFileSync(path.join(root,'dir','child'),'child');tar(root,['dir']);
  await assert.rejects(()=>verifyStagingArchive(root,'candidate.tgz',['a.txt']),/nonregular|Unsupported staging archive path/);
  fs.linkSync(path.join(root,'a.txt'),path.join(root,'alias.txt'));tar(root,['a.txt','alias.txt']);
  fs.unlinkSync(path.join(root,'alias.txt'));fs.writeFileSync(path.join(root,'alias.txt'),'a');
  await assert.rejects(()=>verifyStagingArchive(root,'candidate.tgz',['a.txt','alias.txt']),/nonregular/);
}));
test('both publisher transactions verify inventory before scp',()=>{
  for(const [file,root,files,archive] of [
    ['deploy-staging.mjs','packageRoot','manifest','packageArchive'],
    ['deploy-staging-content.mjs','packageRoot','promotable','archiveRel'],
  ]){
    const text=fs.readFileSync(new URL(`../scripts/${file}`,import.meta.url),'utf8');
    const check=text.indexOf('const archiveInventory = await verifyStagingArchive('),upload=text.indexOf("checked(run('scp',",check);
    const admission=text.indexOf(`assertArchiveSources(${root}, ${files});`);
    assert.ok(admission>0&&check>admission&&upload>check);
    assert.ok(text.includes(`verifyStagingArchive(${root}, ${archive}, ${files})`));
    assert.ok(text.includes(file==='deploy-staging.mjs'?'const packageRoot = prepared?.tree || ROOT;':"const packageRoot = isolated ? fs.mkdtempSync(path.join(tempDir, 'tree-')) : ROOT;"));
    assert.match(text,/run\('tar',[^\n]+\{ cwd: packageRoot,/);
  }
});
test('full staging publisher writes the matching live and local continuity summary', () => fixture(async packageRoot => {
  const appRoot = new URL('../', import.meta.url);
  const publisher = fs.readFileSync(new URL('scripts/deploy-staging.mjs', appRoot), 'utf8');
  const receiptPath = 'api/staging-deploy-receipt.json';
  const historyPath = 'data/staging-deploy-history.ndjson';
  const finalReceipt = JSON.parse(fs.readFileSync(new URL(receiptPath, appRoot)));
  const priorHistory = fs.readFileSync(new URL(historyPath, appRoot), 'utf8').trimEnd().split('\n').slice(0, -1).join('\n') + '\n';
  const start = publisher.indexOf('  const historyOut = ');
  const end = publisher.indexOf('  console.log(`deploy-staging: deployed ', start);
  assert.ok(start >= 0 && end > start, 'find the publisher evidence transaction');
  fs.mkdirSync(path.join(packageRoot, 'api'));
  fs.mkdirSync(path.join(packageRoot, 'data'));
  fs.writeFileSync(path.join(packageRoot, historyPath), priorHistory);
  const runTransaction = ({ installAndReadPublicFile, installAndReadReceipt }) => vm.runInNewContext(publisher.slice(start, end), {
    fs, path, packageRoot, finalReceipt, RECEIPT_REL: receiptPath, HISTORY_REL: historyPath, CONTINUITY_ARTIFACT_PATH,
    appendStagingDeployHistory, parseStagingDeployHistory, renderStagingDeployHistory, buildContinuitySummary,
    writeJsonAtomic, writeTextAtomic, IMMUTABLE: false, prepared: null,
    installAndReadPublicFile, installAndReadReceipt,
  });
  assert.throws(() => runTransaction({
    installAndReadPublicFile: (file) => {
      if (file === CONTINUITY_ARTIFACT_PATH) throw new Error('continuity verification failed');
    },
    installAndReadReceipt: () => assert.fail('verified receipt installed despite failed continuity'),
  }), /continuity verification failed/);
  assert.equal(fs.readFileSync(path.join(packageRoot, historyPath), 'utf8'), priorHistory);
  assert.equal(fs.existsSync(path.join(packageRoot, receiptPath)), false);

  const installed = new Map();
  runTransaction({
    installAndReadPublicFile: (file, text) => installed.set(file, text),
    installAndReadReceipt: (receipt) => installed.set(receiptPath, receipt),
  });
  assert.deepEqual([...installed.keys()], [historyPath, CONTINUITY_ARTIFACT_PATH, receiptPath]);
  const local = fs.readFileSync(path.join(packageRoot, CONTINUITY_ARTIFACT_PATH), 'utf8');
  assert.equal(installed.get(CONTINUITY_ARTIFACT_PATH), local);
  assert.equal(installed.get(historyPath), fs.readFileSync(path.join(packageRoot, historyPath), 'utf8'));
  assertSummaryMatchesLedger(JSON.parse(local), installed.get(historyPath), finalReceipt);
  assert.equal(JSON.parse(local).ledger.head.receiptId, finalReceipt.receiptId);
}));
test('full publisher admits the materialized package root and refuses junction substitutions',()=>fixture(async root=>{
  const text=fs.readFileSync(new URL('../scripts/deploy-staging.mjs',import.meta.url),'utf8');
  const statement=text.match(/^\s*assertArchiveSources\([^;\n]+\);/m)?.[0];
  assert.ok(statement,'publisher must perform source admission');
  const sourceRoot=path.join(root,'source'),packageRoot=path.join(root,'prepared');
  fs.mkdirSync(sourceRoot);fs.mkdirSync(packageRoot);fs.mkdirSync(path.join(packageRoot,'nested'));
  fs.writeFileSync(path.join(packageRoot,'nested','file.txt'),'materialized package only');
  const admit=(prepared=packageRoot)=>vm.runInNewContext(statement,{assertArchiveSources,ROOT:sourceRoot,packageRoot:prepared,manifest:['nested/file.txt']});
  assert.doesNotThrow(()=>admit(),'package-only files must be admitted even when absent from ROOT');
  fs.mkdirSync(path.join(sourceRoot,'nested'));fs.writeFileSync(path.join(sourceRoot,'nested','file.txt'),'safe decoy source');
  fs.unlinkSync(path.join(packageRoot,'nested','file.txt'));fs.rmdirSync(path.join(packageRoot,'nested'));
  fs.symlinkSync(path.join(sourceRoot,'nested'),path.join(packageRoot,'nested'),process.platform==='win32'?'junction':'dir');
  assert.throws(()=>admit(),/real directory parents/,'safe ROOT must not conceal a junction inside the prepared package');
  fs.unlinkSync(path.join(packageRoot,'nested'));fs.mkdirSync(path.join(packageRoot,'nested'));
  fs.writeFileSync(path.join(packageRoot,'nested','file.txt'),'restored regular package');
  const alias=path.join(root,'prepared-alias');
  fs.symlinkSync(packageRoot,alias,process.platform==='win32'?'junction':'dir');
  assert.throws(()=>admit(alias),/Unsafe archive root/,'the prepared root itself must not be a junction');
}));
test('new inventory is retained and manifest-bound while historical receipts remain readable',()=>{
  const inventory=compareArchiveInventory(['a.txt'],'a.txt\n','-rw-r--r-- fixture\n');
  const input={generatedAt:new Date().toISOString(),commitSha:'a'.repeat(40),sourceFingerprint:'b'.repeat(24),candidateRoot:'c'.repeat(64),candidateLeafCount:1,archiveSha256:'d'.repeat(64),archiveBytes:1,deployId:'20261024000000',manifestFileCount:1,remoteFileCount:1,remoteRoot:'/opt/studio/staging/website',parity:{candidateBuildSha:'a'.repeat(40),artifactManifest:{candidateRoot:'c'.repeat(64)}}};
  validateStagingDeployReceipt(createStagingDeployReceipt(input));
  const receipt=createStagingDeployReceipt({...input,archiveInventory:inventory});
  assert.deepEqual(receipt.archive.inventory,inventory);validateStagingDeployReceipt(receipt);
  for(const mutation of [{fileCount:2},{regularFilesOnly:false},{inventorySha256:'invalid'},{schemaVersion:2}]){
    const changed=structuredClone(receipt);Object.assign(changed.archive.inventory,mutation);assert.throws(()=>validateStagingDeployReceipt(changed),/inventory/);
  }
});

test('gzip CRC corruption is rejected even when installed tar lists it',()=>fixture(async root=>{
  tar(root,['a.txt']);const bytes=fs.readFileSync(path.join(root,'candidate.tgz'));bytes[bytes.length-8]^=255;fs.writeFileSync(path.join(root,'candidate.tgz'),bytes);
  await assert.rejects(()=>verifyStagingArchive(root,'candidate.tgz',['a.txt']),/gzip integrity failed/);
}));
