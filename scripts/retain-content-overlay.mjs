#!/usr/bin/env node
// @ci-publisher-verifier deployment-preservation
// Replay only receipt-authorized, actually served content, never a prior whole tree.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { execFileSync } from './lib/safe-spawn.mjs';
import { classifyPath } from './check-content-hotfix-gate.mjs';
import { isDeskContentPath } from './lib/desk-content-paths.mjs';
import { readPathList } from './lib/path-list.mjs';
import { restoreApplicationReports, restoreDeskReports, verifyDeskReports, verifyServedDeskReports } from './lib/desk-compiled-reports.mjs';
import { parsePagesRedirects, matchPagesRedirect, redirectLocation } from '../cloudflare/pages-redirects.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ORIGIN = 'https://vaultsparkstudios-website.pages.dev';
export const CONTENT_HISTORY_PATH = 'data/content-deploy-history.ndjson';
// Cloudflare Pages caps each served asset at 25 MiB.
export const CONTENT_HISTORY_MAX_BYTES = 25 * 1024 * 1024;
const hash = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const sha = value => /^[a-f0-9]{40}$/.test(value || '');
const digest = value => /^[a-f0-9]{64}$/.test(value || '');
const workflowOwned = new Set(['api/build-sha.json', 'api/content-deploy-receipt.json', 'api/content-release-continuity.json', CONTENT_HISTORY_PATH]);
const leafRoot = rows => hash(rows.map(row => `${row.path}\0${row.sha256}\0${row.bytes}`).join('\n'));
const stable = value => Array.isArray(value) ? `[${value.map(stable).join(',')}]` : value && typeof value === 'object' ? `{${Object.keys(value).sort().map(key => `${JSON.stringify(key)}:${stable(value[key])}`).join(',')}}` : JSON.stringify(value);
const validPath = value => typeof value === 'string' && /^[a-zA-Z0-9_./-]+$/.test(value) && !value.split('/').some(v => !v || v === '.' || v === '..') && !value.startsWith('/') && value !== 'assets/shell-manifest.json' && classifyPath(value) === 'content';
export const retainedContentAssociation = value => ({retainedContentSha256:hash(stable(value)),retainedContentManifestRoot:value.manifestRoot,retainedContentCount:value.rows.length});
export const preparedArtifactDigest = artifact => hash(stable(artifact));
export const retainedRoute = file => `/${file.replace(/index\.html$/, '').replace(/\.html$/, '')}`;

export function validateReceiptRetention(receipt, {required = false} = {}) {
  const fields=['retainedContentSha256','retainedContentManifestRoot','retainedContentCount'];
  const hasLedger=Object.hasOwn(receipt,'retainedContent'), hasFields=fields.some(key=>Object.hasOwn(receipt,key));
  if ((required || hasFields) && !hasLedger || hasLedger && fields.some(key=>!Object.hasOwn(receipt,key))) throw Error('retained content ledger and association must be paired');
  if (!hasLedger) return null;
  validateRetainedContent(receipt.retainedContent,receipt.baselineSha);
  if (Object.entries(retainedContentAssociation(receipt.retainedContent)).some(([key,value])=>receipt[key]!==value)) throw Error('retained content candidate association differs');
  return receipt.retainedContent;
}

export function verifyPriorHistory(receipt, text) {
  const rows = String(text).split(/\r?\n/).filter(Boolean).map(line => JSON.parse(line));
  const row = rows.at(-1);
  if (!row || row.receiptId !== receipt.receiptId) throw Error('prior receipt is not deployed history head');
  const { receiptId, ...body } = row;
  if (hash(stable(body)) !== receiptId || Object.keys(body).some(key => stable(body[key]) !== stable(receipt[key]))) throw Error('prior receipt differs from hash-bound history');
  if (Object.hasOwn(body, 'preparedArtifactSha256')) {
    if (Object.hasOwn(body, 'preparedArtifact') || !receipt.preparedArtifact
      || preparedArtifactDigest(receipt.preparedArtifact) !== body.preparedArtifactSha256) {
      throw Error('prior prepared artifact differs from hash-bound history');
    }
  } else if (receipt.preparedArtifact && !Object.hasOwn(body, 'preparedArtifact')) {
    throw Error('prior prepared artifact is missing from hash-bound history');
  }
  if (receipt.retainedContent || row.retainedContentSha256) {
    if (!receipt.retainedContent || Object.entries(retainedContentAssociation(receipt.retainedContent)).some(([key,value]) => row[key] !== value)) throw Error('prior retained content differs from hash-bound history');
  }
}

export function validateRetainedContent(value, baseline) {
  if (!value || value.schemaVersion !== '1.0' || value.baselineSha !== baseline || !(digest(value.priorReceiptId) || value.priorReceiptId === null && value.rows?.length === 0)
    || !Array.isArray(value.rows) || value.rows.length > 10000 || value.manifestRoot !== leafRoot(value.rows)) throw Error('invalid retained content ledger');
  const seen = new Set();
  for (const row of value.rows) {
    if (!validPath(row.path) || workflowOwned.has(row.path) || isDeskContentPath(row.path) || seen.has(row.path) || !sha(row.sourceCommit)
      || !digest(row.sha256) || !Number.isSafeInteger(row.bytes) || row.bytes < 0 || row.bytes > 15 * 1024 * 1024) throw Error('invalid retained content row');
    seen.add(row.path);
  }
  return value;
}

export function retainedRows(receipt, stamp, baseline, currentPaths = []) {
  if (sha(baseline) && stamp.sha === baseline && stamp.baselineSha == null && stamp.contentLaneHead == null) {
    return {schemaVersion:'1.0',baselineSha:baseline,priorReceiptId:null,manifestRoot:leafRoot([]),rows:[]};
  }
  if (!sha(baseline) || stamp.sha !== baseline || stamp.baselineSha !== baseline || !sha(stamp.contentLaneHead)
    || receipt.baselineSha !== baseline || receipt.contentLaneHead !== stamp.contentLaneHead
    || receipt.type !== 'content-release-verification' || !['exact', 'prepared-exact'].includes(receipt.contentVerdict)
    || !digest(receipt.receiptId) || !Array.isArray(receipt.leaves) || receipt.promotedCount !== receipt.leaves.length
    || receipt.manifestRoot !== leafRoot(receipt.leaves)) throw Error('prior deployed content evidence is invalid');
  const rows = new Map();
  if (receipt.retainedContent) for (const row of validateRetainedContent(receipt.retainedContent, baseline).rows) rows.set(row.path, row);
  const seen = new Set();
  for (const leaf of receipt.leaves) {
    if (!validPath(leaf.path) || seen.has(leaf.path) || !digest(leaf.sha256) || !Number.isSafeInteger(leaf.bytes) || leaf.bytes < 0 || leaf.bytes > 15 * 1024 * 1024) throw Error('invalid prior deployed leaf');
    seen.add(leaf.path);
    if (!isDeskContentPath(leaf.path) && !workflowOwned.has(leaf.path)) rows.set(leaf.path, { path: leaf.path, sha256: leaf.sha256, bytes: leaf.bytes, sourceCommit: receipt.contentLaneHead });
  }
  for (const file of currentPaths) rows.delete(file);
  const result = [...rows.values()].sort((a, b) => a.path.localeCompare(b.path));
  if (result.reduce((total, row) => total + row.bytes, 0) > 300 * 1024 * 1024) throw Error('retained content exceeds byte bound');
  return validateRetainedContent({ schemaVersion: '1.0', baselineSha: baseline, priorReceiptId: receipt.receiptId, manifestRoot: leafRoot(result), rows: result }, baseline);
}

export async function verifyRetainedBytes(ledger, { readSource, readBaseline, fetchBytes, redirectRules = [], baselineRedirectSha256 }) {
  let next = 0;
  const verified = new Map();
  await Promise.all(Array.from({ length: Math.min(6, ledger.rows.length) }, async () => {
    while (next < ledger.rows.length) {
      const row = ledger.rows[next++];
      const source = readSource(row.sourceCommit, row.path);
      if (source.length !== row.bytes || hash(source) !== row.sha256) throw Error(`retained Git bytes differ: ${row.path}`);
      // Content-addressed additions are allowed; baseline executables remain immutable.
      if (/\.(?:m?js)$/i.test(row.path)) {
        const baseline = readBaseline(row.path);
        if (baseline && !baseline.equals(source)) throw Error(`retained content would replace baseline executable: ${row.path}`);
      }
      const route = retainedRoute(row.path), redirect = matchPagesRedirect(redirectRules, route);
      const live = await fetchBytes(row.path, row.bytes, redirect);
      if (redirect) {
        if (!digest(baselineRedirectSha256) || live.status !== redirect.status || typeof live.location !== 'string'
          || new URL(live.location, ORIGIN).href !== redirectLocation(redirect.to, '', ORIGIN)) throw Error(`retained baseline redirect differs: ${row.path}`);
        row.evidence = {class:'baseline-redirect-shadowed',route,status:live.status,location:redirectLocation(redirect.to,'',ORIGIN),baselineRedirectSha256};
      } else {
        if (!Buffer.isBuffer(live) || live.length !== row.bytes || hash(live) !== row.sha256) throw Error(`retained served bytes differ: ${row.path}`);
        row.evidence = {class:'served-bytes',route};
      }
      verified.set(row.path, source);
    }
  }));
  return verified;
}

export function verifyRetainedCandidate(ledger, root, {requireEvidence = false} = {}) {
  validateRetainedContent(ledger, ledger.baselineSha);
  if (!fs.lstatSync(root).isDirectory() || fs.lstatSync(root).isSymbolicLink()) throw Error('retained candidate root is not a real directory');
  verifyDeskReports(ledger, root);
  for (const row of ledger.rows) {
    if (requireEvidence && !['served-bytes','baseline-redirect-shadowed'].includes(row.evidence?.class)) throw Error('retained candidate evidence missing');
    if (row.evidence?.class === 'baseline-redirect-shadowed') {
      const target=path.join(root,'_redirects'), stat=fs.lstatSync(target);
      if (!stat.isFile() || stat.isSymbolicLink() || stat.nlink!==1) throw Error('retained redirect policy is not regular');
      const policy=fs.readFileSync(target), rule=matchPagesRedirect(parsePagesRedirects(policy.toString('utf8')),retainedRoute(row.path));
      if (hash(policy)!==row.evidence.baselineRedirectSha256 || !rule || rule.status!==row.evidence.status || redirectLocation(rule.to,'',ORIGIN)!==row.evidence.location) throw Error('retained candidate redirect policy differs');
    }
    let target = root;
    for (const segment of row.path.split('/')) {
      target = path.join(target, segment);
      const stat = fs.lstatSync(target);
      if (stat.isSymbolicLink() || (target === path.join(root,row.path) ? !stat.isFile() || stat.nlink !== 1 : !stat.isDirectory())) throw Error('retained candidate contains nonregular path');
    }
    const bytes = fs.readFileSync(path.join(root, row.path));
    if (bytes.length !== row.bytes || hash(bytes) !== row.sha256) throw Error(`retained candidate bytes differ: ${row.path}`);
  }
}

// Same cat-file framing used by production-postflight; one process for exact blobs.
function readGitBatch(specs) {
  const batch = execFileSync('git', ['cat-file', '--batch'], {cwd:ROOT,input:specs.join('\n')+'\n',maxBuffer:350*1024*1024});
  let offset=0; const result=new Map();
  for (const spec of specs) {
    const end=batch.indexOf(10,offset);
    if (end<offset) throw Error('retained Git batch header missing');
    const header=batch.subarray(offset,end).toString('utf8'); offset=end+1;
    if (header===`${spec} missing`) {result.set(spec,null);continue;}
    const parts=header.split(' '), size=Number(parts[2]);
    if (!sha(parts[0]) || parts[1]!=='blob' || !Number.isSafeInteger(size) || size<0 || size>15*1024*1024 || batch[offset+size]!==10) throw Error('invalid retained Git blob');
    result.set(spec,batch.subarray(offset,offset+size)); offset+=size+1;
  }
  if(offset!==batch.length) throw Error('retained Git batch trailing bytes');
  return result;
}

function createReadback() {
  const deadline=AbortSignal.timeout(5*60*1000), cancellation=new AbortController();
  // S423: the release receipt grows about 2.7 KB per path and passed 2 MB at 865 paths,
  // which refused every Desk release after the first. Retained files keep their exact bound.
  const fetchBytes=async(file,expected=16*1024*1024,expectedRedirect=null)=>{
    let response;
    try {response=await fetch(`${ORIGIN}${retainedRoute(file)}`,{redirect:'manual',signal:AbortSignal.any([deadline,cancellation.signal,AbortSignal.timeout(30000)]),headers:{'Cache-Control':'no-cache'}});}
    catch(error){throw Error(`retained content fetch failed: ${file} (${error.cause?.code||error.name})`);}
    if(expectedRedirect){await response.body?.cancel();return {status:response.status,location:response.headers.get('location')};}
    if(!response.ok && !(file==='404.html'&&response.status===404))throw Error(`retained content HTTP ${response.status}: ${file}`);
    const chunks=[];let size=0;
    for await(const chunk of response.body){size+=chunk.length;if(size>expected)throw Error(`retained content byte bound: ${file}`);chunks.push(chunk);}
    return Buffer.concat(chunks);
  };
  return {fetchBytes,cancel:()=>cancellation.abort()};
}

export async function verifyLiveRetainedContent({receipt,candidateRoot,fetchBytes}) {
  const ledger=validateReceiptRetention(receipt,{required:true});
  verifyRetainedCandidate(ledger,candidateRoot,{requireEvidence:true});
  const readback=fetchBytes?{fetchBytes,cancel:()=>{}}:createReadback();
  const read=readback.fetchBytes;
  try {
    const stampBytes=await read('api/build-sha.json'), stamp=JSON.parse(stampBytes);
    const receiptBytes=await read('api/content-deploy-receipt.json'), liveReceipt=JSON.parse(receiptBytes);
    if(stamp.sha!==receipt.baselineSha || stamp.baselineSha!==receipt.baselineSha || stamp.contentLaneHead!==receipt.contentLaneHead
      || liveReceipt.receiptId!==receipt.receiptId || liveReceipt.baselineSha!==receipt.baselineSha || liveReceipt.contentLaneHead!==receipt.contentLaneHead
      || retainedContentAssociation(validateReceiptRetention(liveReceipt,{required:true})).retainedContentSha256!==receipt.retainedContentSha256)throw Error('post-deploy retained release association differs');
    const policy=fs.readFileSync(path.join(candidateRoot,'_redirects')), measured=structuredClone(ledger);
    await verifyRetainedBytes(measured,{readSource:(_commit,file)=>fs.readFileSync(path.join(candidateRoot,file)),readBaseline:()=>null,fetchBytes:read,redirectRules:parsePagesRedirects(policy.toString('utf8')),baselineRedirectSha256:hash(policy)});
    await verifyServedDeskReports(ledger, read);
    if(retainedContentAssociation(measured).retainedContentSha256!==receipt.retainedContentSha256)throw Error('post-deploy retained evidence differs');
    if(!(await read('api/build-sha.json')).equals(stampBytes)||!(await read('api/content-deploy-receipt.json')).equals(receiptBytes))throw Error('production changed during post-deploy retained readback');
    const evidence={};for(const row of measured.rows)evidence[row.evidence.class]=(evidence[row.evidence.class]||0)+1;
    return {schemaVersion:'1.0',phase:'post-deploy-retained-readback',verifiedAt:new Date().toISOString(),baselineSha:receipt.baselineSha,contentLaneHead:receipt.contentLaneHead,candidateReceiptId:receipt.receiptId,...retainedContentAssociation(ledger),evidence,exact:true};
  }catch(error){readback.cancel();throw error;}
}

async function main() {
  const argv = process.argv.slice(2);
  const arg = name => { const at = argv.indexOf(name); if (at < 0 || !argv[at + 1] || argv[at + 1].startsWith('--')) throw Error(`missing ${name}`); return argv[at + 1]; };
  if(argv.includes('--verify-live-retained')){
    const dist=path.resolve(arg('--dist')),receipt=JSON.parse(fs.readFileSync(path.join(dist,'api/content-deploy-receipt.json'),'utf8'));
    const result=await verifyLiveRetainedContent({receipt,candidateRoot:dist}),output=path.resolve(arg('--output'));
    fs.mkdirSync(path.dirname(output),{recursive:true});fs.writeFileSync(output,`${JSON.stringify(result,null,2)}\n`);
    console.log(`retain-content-overlay: post-deploy retained readback exact ${result.retainedContentCount} paths`);return;
  }
  if(argv.includes('--application-reports')){
    const root=path.resolve(arg('--dist'));
    if (!/^pages-dist(?:[-.].*)?$/.test(path.basename(root)) || fs.lstatSync(root).isSymbolicLink()) throw Error('report restoration requires a real pages-dist directory');
    const restored=await restoreApplicationReports({root,baseline:arg('--baseline')});
    console.log(`retain-content-overlay: restored ${restored.length} application reports`);return;
  }
  const baseline = arg('--baseline'), dist = path.resolve(arg('--dist')), output = path.resolve(arg('--output'));
  if (!/^pages-dist(?:[-.].*)?$/.test(path.basename(dist)) || fs.lstatSync(dist).isSymbolicLink()) throw Error('retention requires a real pages-dist directory');
  const {fetchBytes,cancel}=createReadback();
  const paths = readPathList(argv, {});
  if (!paths.length || paths.some(file => !isDeskContentPath(file))) throw Error('retention invocation requires only current Desk paths');
  const stampBytes = await fetchBytes('api/build-sha.json'), stamp = JSON.parse(stampBytes);
  const baselineOnly = stamp.sha === baseline && stamp.baselineSha == null && stamp.contentLaneHead == null;
  const receiptBytes = baselineOnly ? null : await fetchBytes('api/content-deploy-receipt.json');
  const receipt = receiptBytes ? JSON.parse(receiptBytes) : null;
  const readHistory = () => fetchBytes(CONTENT_HISTORY_PATH, CONTENT_HISTORY_MAX_BYTES);
  const historyBytes = baselineOnly ? null : await readHistory();
  if (historyBytes) verifyPriorHistory(receipt, historyBytes.toString('utf8'));
  const ledger = retainedRows(receipt, stamp, baseline, paths);
  for (const commit of new Set(ledger.rows.map(row => row.sourceCommit))) {
    execFileSync('git', ['merge-base', '--is-ancestor', baseline, commit], { cwd: ROOT });
    execFileSync('git', ['merge-base', '--is-ancestor', commit, 'HEAD'], { cwd: ROOT });
  }
  const specs=[`${baseline}:_redirects`,...new Set(ledger.rows.flatMap(row=>[`${row.sourceCommit}:${row.path}`,...(/\.(?:m?js)$/i.test(row.path)?[`${baseline}:${row.path}`]:[])]))];
  const blobs=specs.length?readGitBatch(specs):new Map();
  const baselineRedirects=blobs.get(`${baseline}:_redirects`);
  const checkRedirects=()=>{if(!baselineRedirects || !fs.readFileSync(path.join(dist,'_redirects')).equals(baselineRedirects))throw Error('candidate baseline redirect policy differs');};
  checkRedirects();
  const bytes = await verifyRetainedBytes(ledger, { readSource: (commit,file) => {const value=blobs.get(`${commit}:${file}`);if(!value)throw Error(`retained Git source missing: ${file}`);return value;}, readBaseline: file => blobs.get(`${baseline}:${file}`), fetchBytes, redirectRules:parsePagesRedirects(baselineRedirects.toString('utf8')),baselineRedirectSha256:hash(baselineRedirects) }).catch(error=>{cancel();throw error;});
  const confirmRelease = async () => {
    if (!(await fetchBytes('api/build-sha.json')).equals(stampBytes) || receiptBytes && !(await fetchBytes('api/content-deploy-receipt.json')).equals(receiptBytes)
      || historyBytes && !(await readHistory()).equals(historyBytes)) throw Error('production changed during retained content verification');
  };
  await restoreDeskReports({root:dist, ledger, paths, readLive:fetchBytes, confirmRelease});
  for (const row of ledger.rows) {
    const target = path.join(dist, row.path);
    let current = dist;
    for (const segment of row.path.split('/')) {
      current = path.join(current, segment);
      if (fs.existsSync(current) && fs.lstatSync(current).isSymbolicLink()) throw Error('retained target contains symlink');
    }
    fs.mkdirSync(path.dirname(target), { recursive: true });
    // Unlink regular baseline files first; never write through an existing hard link.
    if (fs.existsSync(target)) fs.unlinkSync(target);
    fs.writeFileSync(target, bytes.get(row.path), { flag: 'wx' });
  }
  verifyRetainedCandidate(ledger, dist);
  checkRedirects();
  fs.mkdirSync(path.dirname(output), { recursive: true });
  fs.writeFileSync(output, `${JSON.stringify(ledger, null, 2)}\n`);
  const historyOutput = path.resolve(arg('--history-output'));
  fs.mkdirSync(path.dirname(historyOutput), {recursive:true});
  fs.writeFileSync(historyOutput, historyBytes || Buffer.alloc(0));
  console.log(`retain-content-overlay: verified and retained ${ledger.rows.length} prior content paths`);
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main().catch(error => { console.error(`retain-content-overlay: ${error.message}`); process.exitCode = 1; });
