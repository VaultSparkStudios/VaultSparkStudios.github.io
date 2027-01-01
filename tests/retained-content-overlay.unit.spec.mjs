import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {
  CONTENT_HISTORY_MAX_BYTES, preparedArtifactDigest, retainedRows, verifyRetainedBytes,
  verifyRetainedCandidate, validateRetainedContent, verifyPriorHistory, retainedContentAssociation,
  validateReceiptRetention, verifyLiveRetainedContent,
} from '../scripts/retain-content-overlay.mjs';
import { appendRow } from '../scripts/build-content-release-receipt.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {parsePagesRedirects} from '../cloudflare/pages-redirects.js';
import {execFileSync} from '../scripts/lib/safe-spawn.mjs';

const baseline = 'a'.repeat(40), original = 'b'.repeat(40), next = 'c'.repeat(40);
const hash = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const leaf = (file, text) => ({ path: file, sha256: hash(text), bytes: Buffer.byteLength(text) });
const root = leaves => hash(leaves.map(row => `${row.path}\0${row.sha256}\0${row.bytes}`).join('\n'));
const receipt = (leaves, head = original, retainedContent) => ({type:'content-release-verification', baselineSha:baseline, contentLaneHead:head, contentVerdict:'exact', receiptId:hash(head), promotedCount:leaves.length, manifestRoot:root(leaves), leaves, ...(retainedContent ? {retainedContent} : {})});
const stamp = head => ({sha:baseline, baselineSha:baseline, contentLaneHead:head});

test('only inherited non-Desk paths survive; a second Desk release preserves original source provenance', () => {
  const old = leaf('projects/index.html', 'old deployed project'), desk = leaf('news/index.html', 'old Desk');
  const first = retainedRows(receipt([old, desk]), stamp(original), baseline, ['news/index.html']);
  assert.deepEqual(first.rows, [{...old, sourceCommit:original}]);
  const second = retainedRows(receipt([leaf('news/index.html','new Desk')], next, first), stamp(next), baseline, ['news/index.html']);
  assert.deepEqual(second.rows, first.rows);
  const third = retainedRows(receipt([leaf('projects/index.html','new project')], next, first), stamp(next), baseline);
  assert.equal(third.rows[0].sourceCommit, next);
  assert.equal(third.rows[0].sha256, hash('new project'));
});

test('missing, stale, malformed, duplicate and unsafe prior evidence fails closed', () => {
  const good = receipt([leaf('projects/index.html','project')]);
  for (const bad of [{}, {...good, baselineSha:next}, {...good, manifestRoot:hash('bad')}, {...good, promotedCount:0}, receipt([good.leaves[0],good.leaves[0]]), ...['../projects/index.html','_headers','assets/shell-manifest.json','projects/x:stream.html','projects/x?bad.html','projects/x%2f.html','projects/x\n.html'].map(file=>receipt([leaf(file,'bad')]))]) {
    assert.throws(() => retainedRows(bad, stamp(original), baseline));
  }
  assert.throws(() => retainedRows(good, stamp(next), baseline));
  assert.throws(() => retainedRows({...good, retainedContent:{}}, stamp(original), baseline));
});

test('a full baseline deployment has empty retention, while an overlay with missing receipt refuses', () => {
  const empty=retainedRows(null,{sha:baseline,baselineSha:null,contentLaneHead:null},baseline);
  assert.equal(empty.rows.length,0); assert.equal(empty.priorReceiptId,null);
  validateRetainedContent(empty,baseline);
  assert.throws(()=>retainedRows(null,stamp(original),baseline));
});

test('workflow-owned provenance is regenerated rather than replayed from source', () => {
  const ledger=retainedRows(receipt([leaf('api/build-sha.json','old source stamp'),leaf('projects/index.html','project')]),stamp(original),baseline);
  assert.deepEqual(ledger.rows.map(row=>row.path),['projects/index.html']);
});

test('source and actual served bytes must both match; baseline executable replacement is rejected', async () => {
  const bytes = Buffer.from('deployed'), ledger = retainedRows(receipt([leaf('projects/index.html',bytes)]), stamp(original), baseline);
  const options = {readSource:(commit,file) => {assert.equal(commit,original); assert.equal(file,'projects/index.html'); return bytes;}, readBaseline:() => null, fetchBytes:async () => bytes};
  assert.equal((await verifyRetainedBytes(ledger,options)).get('projects/index.html').toString(),'deployed');
  await assert.rejects(verifyRetainedBytes(ledger,{...options,readSource:()=>Buffer.from('wrong')}),/Git bytes differ/);
  await assert.rejects(verifyRetainedBytes(ledger,{...options,fetchBytes:async()=>Buffer.from('wrong')}),/served bytes differ/);
  const js = retainedRows(receipt([leaf('assets/test.shell-1234567890.js',bytes)]),stamp(original),baseline);
  await assert.rejects(verifyRetainedBytes(js,{...options,readSource:()=>bytes,readBaseline:()=>Buffer.from('baseline')}),/baseline executable/);
});

test('ledger is candidate-ID bound and candidate bytes are rechecked without changing promoted count', () => {
  const bytes=Buffer.from('project'), ledger=retainedRows(receipt([leaf('projects/index.html',bytes)]),stamp(original),baseline);
  const row={type:'content-release-candidate',promotedCount:1,...retainedContentAssociation(ledger)};
  assert.notEqual(appendRow('',row).row.receiptId,appendRow('',{...row,...retainedContentAssociation({...ledger,priorReceiptId:hash('other')})}).row.receiptId);
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'retained-test-'));
  try {
    fs.mkdirSync(path.join(dir,'projects')); fs.writeFileSync(path.join(dir,'projects/index.html'),bytes);
    verifyRetainedCandidate(ledger,dir);
    fs.writeFileSync(path.join(dir,'projects/index.html'),'wrong');
    assert.throws(()=>verifyRetainedCandidate(ledger,dir),/candidate bytes differ/);
    assert.throws(()=>validateRetainedContent({...ledger,baselineSha:next},baseline));
  } finally {fs.rmSync(dir,{recursive:true,force:true});}
});

test('prior carried ledger cannot be altered or omitted under a stale deployed receipt ID', () => {
  const ledger=retainedRows(receipt([leaf('projects/index.html','project')]),stamp(original),baseline);
  const row=appendRow('',{type:'content-release-verification',...retainedContentAssociation(ledger)}).row;
  const text=JSON.stringify(row);
  verifyPriorHistory({...row,retainedContent:ledger,leaves:[]},text);
  assert.throws(()=>verifyPriorHistory(row,text),/hash-bound history/);
  assert.throws(()=>verifyPriorHistory({...row,retainedContent:{...ledger,rows:[]}},text),/hash-bound history/);
  assert.throws(()=>verifyPriorHistory(row,JSON.stringify({...row,retainedContent:{...ledger,rows:[]}})),/hash-bound history/);
});

test('a long legacy history accepts a compact head that binds the full Desk association', () => {
  const type = 'content-release-verification';
  const preparedArtifact = { sourceRows: [{ body: 'x'.repeat(256 * 1024) }] };
  let history = '';
  for (let index = 0; index < 40; index++) {
    const { row } = appendRow(history, { type, preparedArtifact });
    history += JSON.stringify(row) + '\n';
  }
  const legacyHead = JSON.parse(history.trimEnd().split('\n').at(-1));
  verifyPriorHistory(legacyHead, history);
  assert.ok(Buffer.byteLength(history) > 10 * 1024 * 1024);
  assert.ok(Buffer.byteLength(history) < CONTENT_HISTORY_MAX_BYTES);

  const { row } = appendRow(history, { type, preparedArtifactSha256: preparedArtifactDigest(preparedArtifact) });
  assert.equal(row.previousReceiptId, legacyHead.receiptId);
  assert.ok(Buffer.byteLength(JSON.stringify(row)) < 1024);
  const compactHistory = history + JSON.stringify(row) + '\n';
  verifyPriorHistory({ ...row, preparedArtifact }, compactHistory);
  assert.throws(() => verifyPriorHistory(row, compactHistory), /prepared artifact differs/);
  assert.throws(() => verifyPriorHistory({ ...row, preparedArtifact: {} }, compactHistory), /prepared artifact differs/);
  const unboundRow = appendRow(history, { type }).row;
  assert.throws(() => verifyPriorHistory({ ...unboundRow, preparedArtifact }, history + JSON.stringify(unboundRow)), /prepared artifact is missing/);
});

test('candidate generation refuses an upload before the ledger consumes finalization space', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'content-history-limit-'));
  try {
    const priorHistory = path.join(dir, 'prior.ndjson');
    const output = path.join(dir, 'receipt.json');
    const historyOutput = path.join(dir, 'history.ndjson');
    const continuityOutput = path.join(dir, 'continuity.json');
    fs.writeFileSync(priorHistory, JSON.stringify({ padding: 'x'.repeat(CONTENT_HISTORY_MAX_BYTES - 8192) }) + '\n');
    const args = [
      'scripts/build-content-release-receipt.mjs', '--paths', 'index.html',
      '--baseline', baseline, '--head', next, '--history-source', priorHistory,
      '--output', output, '--history-output', historyOutput, '--continuity-output', continuityOutput,
    ];
    assert.throws(
      () => execFileSync(process.execPath, args, { stdio: ['ignore', 'pipe', 'pipe'] }),
      error => /history lacks space within the Pages asset limit/.test(error.stderr.toString()),
    );
    assert.equal(fs.existsSync(output), false);
    assert.equal(fs.existsSync(historyOutput), false);
    assert.equal(fs.existsSync(continuityOutput), false);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('candidate recheck rejects an equal-byte hard link', () => {
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'retained-link-'));
  const ledger=retainedRows(receipt([leaf('projects/index.html','project')]),stamp(original),baseline);
  try {
    fs.mkdirSync(path.join(dir,'projects')); fs.writeFileSync(path.join(dir,'original'),'project');
    fs.linkSync(path.join(dir,'original'),path.join(dir,'projects/index.html'));
    assert.throws(()=>verifyRetainedCandidate(ledger,dir),/nonregular path/);
  } finally {fs.rmSync(dir,{recursive:true,force:true});}
});

test('baseline-shadowed raw files retain original bytes with distinct unchanged-redirect proof', async () => {
  const bytes=Buffer.from('raw old page'), policy=Buffer.from('/ask-founders/ /faq/#ask 301\n');
  const make=()=>retainedRows(receipt([leaf('ask-founders/index.html',bytes)]),stamp(original),baseline);
  const options={readSource:()=>bytes,readBaseline:()=>null,redirectRules:parsePagesRedirects(policy.toString()),baselineRedirectSha256:hash(policy),fetchBytes:async()=>({status:301,location:'/faq/#ask'})};
  const ledger=make(), verified=await verifyRetainedBytes(ledger,options);
  assert.deepEqual(verified.get('ask-founders/index.html'),bytes);
  assert.equal(ledger.rows[0].evidence.class,'baseline-redirect-shadowed');
  for(const observation of [{status:302,location:'/faq/#ask'},{status:301,location:'/other/'},{status:200,location:null}]) await assert.rejects(verifyRetainedBytes(make(),{...options,fetchBytes:async()=>observation}),/redirect differs/);
  await assert.rejects(verifyRetainedBytes(make(),{...options,redirectRules:[]}),/served bytes differ/);
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'retained-redirect-'));
  try {
    fs.mkdirSync(path.join(dir,'ask-founders'));fs.writeFileSync(path.join(dir,'ask-founders/index.html'),bytes);fs.writeFileSync(path.join(dir,'_redirects'),policy);
    verifyRetainedCandidate(ledger,dir,{requireEvidence:true});
    fs.writeFileSync(path.join(dir,'_redirects'),'/ask-founders/ /other/ 301\n');
    assert.throws(()=>verifyRetainedCandidate(ledger,dir,{requireEvidence:true}),/redirect policy differs/);
  }finally{fs.rmSync(dir,{recursive:true,force:true});}
});

test('candidate recheck rejects an equal-byte symlinked parent directory', () => {
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'retained-symlink-'));
  const ledger=retainedRows(receipt([leaf('projects/index.html','project')]),stamp(original),baseline);
  try {
    fs.mkdirSync(path.join(dir,'real')); fs.writeFileSync(path.join(dir,'real/index.html'),'project');
    fs.symlinkSync(path.join(dir,'real'),path.join(dir,'projects'),'junction');
    assert.throws(()=>verifyRetainedCandidate(ledger,dir),/nonregular path/);
  }finally{fs.rmSync(dir,{recursive:true,force:true});}
});

test('finalization boundary refuses dropped ledger, missing association, tampering and prepared missing retention', () => {
  const ledger=retainedRows(receipt([leaf('projects/index.html','project')]),stamp(original),baseline);
  const valid={baselineSha:baseline,retainedContent:ledger,...retainedContentAssociation(ledger)};
  assert.equal(validateReceiptRetention(valid),ledger);
  const {retainedContent,...dropped}=valid;
  assert.throws(()=>validateReceiptRetention(dropped),/must be paired/);
  assert.throws(()=>validateReceiptRetention({baselineSha:baseline,retainedContent:ledger}),/must be paired/);
  assert.throws(()=>validateReceiptRetention({...valid,retainedContentCount:999}),/association differs/);
  assert.throws(()=>validateReceiptRetention({baselineSha:baseline},{required:true}),/must be paired/);
});

test('post-deploy readback is release-bound, observes fresh live bytes and reports its separate phase', async () => {
  const bytes=Buffer.from('project'),ledger=retainedRows(receipt([leaf('projects/index.html',bytes)]),stamp(original),baseline);
  await verifyRetainedBytes(ledger,{readSource:()=>bytes,readBaseline:()=>null,fetchBytes:async()=>bytes});
  const current={baselineSha:baseline,contentLaneHead:next,receiptId:hash('candidate'),retainedContent:ledger,...retainedContentAssociation(ledger)};
  const metadata={...stamp(next)}, dir=fs.mkdtempSync(path.join(os.tmpdir(),'retained-live-'));
  try {
    fs.mkdirSync(path.join(dir,'projects'));fs.writeFileSync(path.join(dir,'projects/index.html'),bytes);fs.writeFileSync(path.join(dir,'_redirects'),'');
    const fetchBytes=async file=>file==='api/build-sha.json'?Buffer.from(JSON.stringify(metadata)):file==='api/content-deploy-receipt.json'?Buffer.from(JSON.stringify(current)):bytes;
    const result=await verifyLiveRetainedContent({receipt:current,candidateRoot:dir,fetchBytes});
    assert.equal(result.phase,'post-deploy-retained-readback');assert.equal(result.exact,true);assert.equal(result.retainedContentCount,1);
    await assert.rejects(verifyLiveRetainedContent({receipt:current,candidateRoot:dir,fetchBytes:async file=>file==='projects/index.html'?Buffer.from('wrong'):fetchBytes(file)}),/served bytes differ/);
    metadata.contentLaneHead=original;
    await assert.rejects(verifyLiveRetainedContent({receipt:current,candidateRoot:dir,fetchBytes}),/release association differs/);
  }finally{fs.rmSync(dir,{recursive:true,force:true});}
});

test('actual finalize CLI rejects dropped or tampered retained ledger before writing verification', () => {
  const ledger=retainedRows(receipt([leaf('projects/index.html','project')]),stamp(original),baseline);
  const valid={baselineSha:baseline,preparedArtifact:{},retainedContent:ledger,...retainedContentAssociation(ledger)};
  const {retainedContent,...dropped}=valid,dir=fs.mkdtempSync(path.join(os.tmpdir(),'retained-finalize-'));
  try{
    const output=path.join(dir,'receipt.json'),verification=path.join(dir,'verification.json'),history=path.join(dir,'history.ndjson');
    fs.writeFileSync(verification,'{}');
    for(const current of [dropped,{...valid,retainedContentCount:999}]){
      fs.writeFileSync(output,JSON.stringify(current));
      assert.throws(()=>execFileSync(process.execPath,['scripts/build-content-release-receipt.mjs','--finalize','--output',output,'--verification-result',verification,'--history-output',history,'--continuity-output',path.join(dir,'continuity.json')],{stdio:['ignore','pipe','pipe']}),error=>/ledger and association must be paired|candidate association differs/.test(error.stderr.toString()));
      assert.equal(fs.existsSync(history),false);
      assert.deepEqual(JSON.parse(fs.readFileSync(output,'utf8')),current);
    }
  }finally{fs.rmSync(dir,{recursive:true,force:true});}
});

import { APPLICATION_REPORTS, restoreApplicationReports, restoreDeskReports, verifyDeskReports, verifyServedDeskReports } from '../scripts/lib/desk-compiled-reports.mjs';
import { partition } from '../scripts/check-content-lane-purity.mjs';
import { servedInventory } from '../scripts/lib/production-postflight.mjs';

function reportFixture(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'desk-reports-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const pin = JSON.parse(fs.readFileSync(new URL('../config/desk-compiled-reports.json', import.meta.url)));
  const files = Object.keys(pin.files);
  const build = 'api/build-sha.json', proof = 'api/release-proof.json';
  const source = pin.source;
  const disk = file => path.join(dir, file);
  const published = new Map();
  const prior = new Map();
  const put = (file, bytes) => {
    fs.mkdirSync(path.dirname(disk(file)), {recursive:true});
    fs.writeFileSync(disk(file), bytes);
  };
  for (const file of files) {
    const bytes = Buffer.from(JSON.stringify({ publicSafe:true, build:{sha:source}, candidateSha:source,
      releaseState:'hold', name:file.endsWith('stats.json') || file.includes('stats-surface') ? 'stats' : file }));
    published.set(file, bytes);
    prior.set(file, file.includes('receipt') ? bytes : Buffer.from('{}'));
    pin.files[file] = { bytes:bytes.length, sha256:hash(bytes) };
    put(file, bytes);
  }
  put('index.html', 'reviewed homepage');
  pin.inventorySha256 = hash(JSON.stringify(servedInventory(dir)));
  const reset = () => { for (const [file, bytes] of prior) put(file, bytes); };
  reset();
  const ledger = retainedRows(null, {sha:source,baselineSha:null,contentLaneHead:null}, source);
  const reads = [];
  const request = async (url, options) => {
    assert.equal(options.redirect, 'error');
    assert.equal(options.credentials, 'omit');
    assert.equal(new URL(url).origin, pin.origin);
    const file = new URL(url).pathname.slice(1);
    reads.push(file);
    return Response.json(JSON.parse(published.get(file)));
  };
  const args = {root:dir, ledger, paths:['index.html'], readLive:async file=>prior.get(file), request, confirmRelease:async()=>{}};
  const run = (overrides={}) => restoreDeskReports({...args,...overrides}, pin);
  return {run, disk, reset, ledger, pin, proof, build, published, prior, dir, reads};
}

test('repair six compiled reports, preserve the overlay stamp and carry the evidence to another edition', async t => {
  const f = reportFixture(t);
  const before = retainedContentAssociation(f.ledger);
  await f.run();
  assert.equal(f.reads.length, 6);
  assert.notEqual(before.retainedContentSha256, retainedContentAssociation(f.ledger).retainedContentSha256);
  for (const [file, bytes] of f.published) {
    assert.deepEqual(fs.readFileSync(f.disk(file)), file === f.build ? f.prior.get(file) : bytes);
  }
  verifyDeskReports(f.ledger, f.dir, f.pin);
  const second = structuredClone(f.ledger);
  delete second.applicationReports;
  f.reset();
  await f.run({ledger:second, readLive:async file=>f.published.get(file), request:()=>assert.fail('no second download')});
  assert.deepEqual(second, f.ledger);
  verifyDeskReports(second, f.dir, f.pin);
  await verifyServedDeskReports(second, async file=>f.published.get(file), f.pin);
});

test('a general content release carries the compiled reports and leaves the next Desk edition publishable', async t => {
  const f = reportFixture(t), baseline = f.pin.source, request = async url => Response.json(JSON.parse(f.published.get(new URL(url).pathname.slice(1))));
  await assert.rejects(restoreApplicationReports({root:f.dir, baseline, request:async url => url.endsWith('stats.json') ? Response.json({other:true}) : request(url)}, f.pin), /original digest/);
  for (const [file, bytes] of f.prior) assert.deepEqual(fs.readFileSync(f.disk(file)), bytes, 'nothing is written before every original is verified');
  await assert.rejects(restoreApplicationReports({root:f.dir, baseline:next, request}, f.pin), /new application baseline/);
  assert.equal((await restoreApplicationReports({root:f.dir, baseline, request}, f.pin)).length, 6);
  for (const [file, bytes] of f.published) assert.deepEqual(fs.readFileSync(f.disk(file)), file === f.build ? f.prior.get(file) : bytes);
  assert.deepEqual(partition(['faith/index.html', ...APPLICATION_REPORTS]).promotable, ['faith/index.html']);
  // The next edition rebuilds from Git and reads the live reports this release left.
  f.reset();
  await f.run({ledger:{...f.ledger, rows:[{path:'faith/index.html'}]}, readLive:async file => f.published.get(file), request:() => assert.fail('no second download')});
});

test('reject drift in the reviewed application, protected receipts or live reports before any write', async t => {
  const f = reportFixture(t);
  for (const target of [f.proof, 'api/promotion-receipt.json', 'api/identity-migration-receipt.json']) {
    await assert.rejects(f.run({readLive:async file=>file===target ? Buffer.from('other') : f.prior.get(file)}),
      /protected receipt|unrecognized live/);
  }
  await assert.rejects(f.run({paths:[f.proof]}), /overlap/);
  await assert.rejects(f.run({ledger:{...f.ledger, rows:[{path:'stats.json'}]}}), /overlap/);
  await assert.rejects(f.run({ledger:{...f.ledger, baselineSha:next}}), /new application baseline/);
  await assert.rejects(f.run({confirmRelease:async()=>{throw Error('release changed');}}), /release changed/);
  assert.equal(f.ledger.applicationReports, undefined);
  for (const [file, bytes] of f.prior) assert.deepEqual(fs.readFileSync(f.disk(file)), bytes);
  fs.writeFileSync(f.disk('index.html'), 'other');
  await assert.rejects(f.run(), /inventory mismatch/);
  for (const [file, bytes] of f.prior) assert.deepEqual(fs.readFileSync(f.disk(file)), bytes);
  assert.equal(f.ledger.applicationReports, undefined);
});

test('reject redirected, unavailable, oversized and modified report sources', async t => {
  const f = reportFixture(t);
  for (const response of [
    () => Response.redirect('https://example.org/'), () => new Response('',{status:503}),
    () => new Response('wrong type'), () => Response.json('x'.repeat(400)), () => Response.json({})
  ]) await assert.rejects(f.run({request:async()=>response()}), /original unavailable|response too large|original digest/);
  f.pin.origin = 'https://vaultsparkstudios-website.pages.dev';
  await assert.rejects(f.run(), /immutable origin/);
  assert.equal(f.ledger.applicationReports, undefined);
});

test('candidate and live readback reject a missing binding, stale file, or hard link', async t => {
  const f = reportFixture(t);
  await f.run();
  const dropped = structuredClone(f.ledger);
  delete dropped.applicationReports;
  assert.throws(()=>verifyDeskReports(dropped,f.dir,f.pin), /report evidence/);
  await assert.rejects(verifyServedDeskReports(dropped,async()=>null,f.pin), /report association/);
  const altered = structuredClone(f.ledger);
  altered.applicationReports.files[f.proof].sha256 = hash('tampered');
  assert.throws(()=>verifyDeskReports(altered,f.dir,f.pin), /report evidence/);
  for (const file of f.published.keys()) {
    if (file === f.build) continue;
    await assert.rejects(verifyServedDeskReports(f.ledger,
      async name=>name === file ? Buffer.from('stale') : f.published.get(name),f.pin), /served mismatch/);
  }
  fs.linkSync(f.disk(f.proof), f.disk('linked'));
  assert.throws(()=>verifyDeskReports(f.ledger,f.dir,f.pin), /unsafe path/);
  fs.unlinkSync(f.disk('linked'));
  fs.writeFileSync(f.disk(f.proof),'{}');
  assert.throws(()=>verifyDeskReports(f.ledger,f.dir,f.pin), /candidate mismatch/);
});

test('release change during live retention readback prevents finalization', async t => {
  const f = reportFixture(t);
  const ledger = retainedRows(null,{sha:baseline,baselineSha:null,contentLaneHead:null},baseline);
  fs.writeFileSync(f.disk('_redirects'),'');
  const candidate = {baselineSha:baseline,contentLaneHead:next,receiptId:hash('id'),retainedContent:ledger,...retainedContentAssociation(ledger)};
  let reads = 0;
  await assert.rejects(verifyLiveRetainedContent({receipt:candidate,candidateRoot:f.dir,fetchBytes:async file=>
    Buffer.from(JSON.stringify(file===f.build ? stamp(++reads===1 ? next : original) : candidate))}), /production changed/);
});
