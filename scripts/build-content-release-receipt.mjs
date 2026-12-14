#!/usr/bin/env node
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readPathList } from './lib/path-list.mjs';
import { loadDeskVariant, deskVariantAssociation } from './lib/desk-baseline-variant.mjs';
import {
  CONTENT_HISTORY_MAX_BYTES, preparedArtifactDigest, retainedContentAssociation,
  validateReceiptRetention, validateRetainedContent, verifyPriorHistory, verifyRetainedCandidate,
} from './retain-content-overlay.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// Pages publishes the candidate before appending its compact verification row.
const HISTORY_FINALIZATION_RESERVE_BYTES = 64 * 1024;
const sha256 = (value) => crypto.createHash('sha256').update(value).digest('hex');
const stable = (value) => {
  if (Array.isArray(value)) return `[${value.map(stable).join(',')}]`;
  if (value && typeof value === 'object') return `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${stable(value[key])}`).join(',')}}`;
  return JSON.stringify(value);
};
const argv = process.argv.slice(2);
const arg = (name, fallback = '') => { const at = argv.indexOf(name); return at >= 0 && argv[at + 1] ? argv[at + 1] : fallback; };

export function appendRow(historyText, row) {
  const rows = String(historyText || '').split(/\r?\n/).filter(Boolean).map((line) => JSON.parse(line));
  const previousReceiptId = rows.at(-1)?.receiptId || null;
  const body = { ...row, previousReceiptId };
  const receiptId = sha256(Buffer.from(stable(body)));
  return { rows: [...rows, { ...body, receiptId }], row: { ...body, receiptId } };
}

function writeArtifacts({ receipt, rows, output, historyOutput, continuityOutput, historyReserveBytes = 0 }) {
  const history = `${rows.map((row) => JSON.stringify(row)).join('\n')}\n`;
  if (Buffer.byteLength(history) + historyReserveBytes > CONTENT_HISTORY_MAX_BYTES) {
    throw Error('content release history lacks space within the Pages asset limit');
  }
  for (const target of [output, historyOutput, continuityOutput]) fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(output, `${JSON.stringify(receipt, null, 2)}\n`);
  fs.writeFileSync(historyOutput, history);
  fs.writeFileSync(continuityOutput, `${JSON.stringify({ schemaVersion: '1.0', generatedAt: receipt.generatedAt, head: rows.at(-1).receiptId, depth: rows.length, current: receipt }, null, 2)}\n`);
}


function preparedMode() {
  for (const flag of ['--desk-variant-plan', '--candidate-root']) {
    const at = argv.indexOf(flag);
    if (argv.filter(v => v === flag).length > 1 || (at >= 0 && (!argv[at + 1] || argv[at + 1].startsWith('--')))) throw Error(`invalid ${flag}`);
  }
  const planFile = arg('--desk-variant-plan'), candidateRoot = arg('--candidate-root');
  if (Boolean(planFile) !== Boolean(candidateRoot)) throw Error('prepared Desk plan and candidate root must be paired');
  return planFile ? loadDeskVariant({ root: ROOT, planFile, candidateRoot, role: 'production' }) : null;
}
const preparedLeaves = context => context.plan.rows.map(row => ({path:row.file,sha256:row.preparedSha256,bytes:row.preparedBytes,sourceSha256:row.sourceSha256,sourceBytes:row.sourceBytes}));
const leavesRoot = leaves => sha256(Buffer.from(leaves.map(leaf => `${leaf.path}\0${leaf.sha256}\0${leaf.bytes}`).join('\n')));

function initial() {
  const prepared = preparedMode(), requestedPaths = readPathList(argv, {}).sort();
  const preparedArtifact = prepared ? deskVariantAssociation(prepared.plan) : null;
  const paths = prepared ? prepared.plan.rows.map(row => row.file) : requestedPaths;
  if (prepared && requestedPaths.length && JSON.stringify(requestedPaths) !== JSON.stringify(paths)) throw Error('prepared Desk promoted path set differs from plan');
  if (!paths.length) throw new Error('--paths must include at least one promoted path');
  const missing = prepared ? [] : paths.filter((rel) => !fs.existsSync(path.join(ROOT, rel)));
  if (missing.length) throw new Error(`promoted path(s) missing: ${missing.join(', ')}`);
  const generatedAt = arg('--generated-at', new Date().toISOString());
  const baselineSha = arg('--baseline', prepared?.plan.baseline.sha);
  const contentLaneHead = arg('--head', prepared?.plan.sourceCommit);
  if (prepared && (baselineSha !== prepared.plan.baseline.sha || contentLaneHead !== prepared.plan.sourceCommit)) throw Error('prepared Desk source or baseline differs');
  if (!/^[a-f0-9]{7,40}$/i.test(baselineSha) || !/^[a-f0-9]{7,40}$/i.test(contentLaneHead)) throw new Error('baseline and head must be git SHAs');
  const leaves = prepared ? preparedLeaves(prepared) : paths.map((rel) => ({ path: rel.replace(/\\/g, '/'), sha256: sha256(fs.readFileSync(path.join(ROOT, rel))), bytes: fs.statSync(path.join(ROOT, rel)).size }));
  const manifestRoot = sha256(Buffer.from(leaves.map((leaf) => `${leaf.path}\0${leaf.sha256}\0${leaf.bytes}`).join('\n')));
  const pathSetSha256 = sha256(Buffer.from(paths.join('\n')));
  const promotionPath = path.join(ROOT, 'api', 'promotion-receipt.json');
  const promotionReceiptSha256 = prepared ? null : fs.existsSync(promotionPath) ? sha256(fs.readFileSync(promotionPath)) : null;
  const discoveryResultPath = arg('--discovery-result');
  const discovery = discoveryResultPath && fs.existsSync(discoveryResultPath) ? JSON.parse(fs.readFileSync(discoveryResultPath, 'utf8')) : null;
  const retainedFile = arg('--retained-content');
  const retainedContent = retainedFile ? validateRetainedContent(JSON.parse(fs.readFileSync(retainedFile, 'utf8')), baselineSha) : null;
  if (prepared && !retainedContent) throw Error('prepared Desk release requires retained content evidence');
  if (retainedContent) {
    if (retainedContent.rows.some(row => paths.includes(row.path))) throw Error('retained content overlaps current promotion');
    verifyRetainedCandidate(retainedContent, path.resolve(arg('--retained-root', arg('--candidate-root', ROOT))), {requireEvidence:true});
  }
  const row = {
    schemaVersion: '1.0', type: 'content-release-candidate', generatedAt,
    baselineSha, contentLaneHead, promotedCount: leaves.length, pathSetSha256, manifestRoot,
    workflowUrl: arg('--workflow-url') || null, promotionReceiptSha256,
    discoveryManifestRoot: discovery?.discoverySelected ? discovery.bundle?.manifestRoot || null : null,
    ...(preparedArtifact ? {preparedArtifactSha256: preparedArtifactDigest(preparedArtifact)} : {}),
    ...(retainedContent ? retainedContentAssociation(retainedContent) : {}),
    contentVerdict: prepared ? 'candidate-prepared-exact' : 'candidate-exact', edgeVerdict: 'pending-post-deploy-verification', publicSafe: true,
  };
  const historySource = arg('--history-source');
  const historyText = historySource && fs.existsSync(historySource) ? fs.readFileSync(historySource, 'utf8') : '';
  if (retainedContent) {
    const historyHead = historyText.split(/\r?\n/).filter(Boolean).map(line=>JSON.parse(line)).at(-1)?.receiptId || null;
    if (historyHead !== retainedContent.priorReceiptId) throw Error('retained content history head differs');
  }
  const appended = appendRow(historyText, row);
  const receipt = {
    ...appended.row, leaves,
    ...(preparedArtifact ? { preparedArtifact } : {}),
    ...(retainedContent ? { retainedContent } : {}),
  };
  prepared?.revalidate();
  writeArtifacts({
    receipt, rows: appended.rows,
    historyReserveBytes: HISTORY_FINALIZATION_RESERVE_BYTES,
    output: path.resolve(arg('--output', path.join(ROOT, 'api', 'content-deploy-receipt.json'))),
    historyOutput: path.resolve(arg('--history-output', path.join(ROOT, 'data', 'content-deploy-history.ndjson'))),
    continuityOutput: path.resolve(arg('--continuity-output', path.join(ROOT, 'api', 'content-release-continuity.json'))),
  });
  console.log(`build-content-release-receipt: candidate ${receipt.receiptId.slice(0, 12)} · ${leaves.length} paths · ${manifestRoot.slice(0, 12)}`);
}

function finalize() {
  const prepared = preparedMode();
  const output = path.resolve(arg('--output'));
  const historyOutput = path.resolve(arg('--history-output'));
  const continuityOutput = path.resolve(arg('--continuity-output'));
  const verification = JSON.parse(fs.readFileSync(path.resolve(arg('--verification-result')), 'utf8'));
  const current = JSON.parse(fs.readFileSync(output, 'utf8'));
  validateReceiptRetention(current,{required:Boolean(prepared||current.preparedArtifact)});
  if (current.retainedContent) {
    validateRetainedContent(current.retainedContent, current.baselineSha);
    if (Object.entries(retainedContentAssociation(current.retainedContent)).some(([key,value])=>current[key]!==value)) throw Error('retained content candidate association differs');
    verifyRetainedCandidate(current.retainedContent, path.resolve(arg('--retained-root', arg('--candidate-root', ROOT))), {requireEvidence:true});
  }
  const retainedVerificationPath=arg('--retained-verification-result');
  const retainedVerification=retainedVerificationPath?JSON.parse(fs.readFileSync(path.resolve(retainedVerificationPath),'utf8')):null;
  if (current.retainedContent && (!retainedVerification || retainedVerification.phase!=='post-deploy-retained-readback' || retainedVerification.exact!==true
    || retainedVerification.candidateReceiptId!==current.receiptId || retainedVerification.baselineSha!==current.baselineSha || retainedVerification.contentLaneHead!==current.contentLaneHead
    || Object.entries(retainedContentAssociation(current.retainedContent)).some(([key,value])=>retainedVerification[key]!==value))) throw Error('post-deploy retained content verification missing or differs');
  if (prepared) {
    const association = deskVariantAssociation(prepared.plan), expectedLeaves = preparedLeaves(prepared);
    if (stable(current.preparedArtifact) !== stable(association) || stable(verification.preparedArtifact) !== stable(association)
      || current.baselineSha !== prepared.plan.baseline.sha || current.contentLaneHead !== prepared.plan.sourceCommit
      || stable(current.leaves) !== stable(expectedLeaves) || current.manifestRoot !== leavesRoot(expectedLeaves)) throw Error('prepared Desk receipt association differs');
    if (verification.contentVerdict !== 'prepared-exact' || verification.summary?.allExact !== true || verification.newsEvidence?.exact !== true
      || !Array.isArray(verification.pages) || verification.pages.some(row => row.exact !== true)
      || !Array.isArray(verification.preparedFiles) || verification.preparedFiles.length !== prepared.plan.rows.length) throw Error('prepared Desk verification is not exact');
    for (const row of prepared.plan.rows) {
      const observed = verification.preparedFiles.filter(v => v.path === row.file);
      if (observed.length !== 1 || observed[0].exact !== true || observed[0].sourceSha256 !== row.sourceSha256
        || observed[0].preparedSha256 !== row.preparedSha256 || observed[0].liveSha256 !== row.preparedSha256 || observed[0].bytes !== row.preparedBytes) throw Error('prepared Desk verified row differs');
    }
    for (const row of prepared.plan.rows.filter(row => row.file.endsWith('.html'))) {
      const pages = verification.pages.filter(page => page.path === row.file);
      if (pages.length !== 1 || pages[0].exact !== true || pages[0].candidateSha256 !== row.preparedSha256 || pages[0].liveSha256 !== row.preparedSha256) throw Error('prepared Desk verified page differs');
    }
    for (const asset of prepared.plan.assets) if (!verification.assets?.some(row => row.path === asset.path && row.sha256 === asset.sha256 && row.bytes === asset.bytes)) throw Error('prepared Desk baseline asset verification missing');
  } else if (current.preparedArtifact || verification.preparedArtifact) throw Error('prepared Desk finalization requires plan and candidate root');
  const historyText = fs.existsSync(historyOutput) ? fs.readFileSync(historyOutput, 'utf8') : '';
  if (prepared) verifyPriorHistory(current, historyText);
  const appended = appendRow(historyText, {
    schemaVersion: '1.0', type: 'content-release-verification', generatedAt: verification.verifiedAt,
    candidateReceiptId: current.receiptId, baselineSha: current.baselineSha, contentLaneHead: current.contentLaneHead,
    manifestRoot: current.manifestRoot, pathSetSha256: current.pathSetSha256,
    ...(prepared ? {preparedArtifactSha256: preparedArtifactDigest(current.preparedArtifact)} : {}),
    ...(current.retainedContent ? retainedContentAssociation(current.retainedContent) : {}),
    ...(retainedVerification ? {retainedVerificationPhase:retainedVerification.phase,retainedVerificationSha256:sha256(Buffer.from(stable(retainedVerification)))} : {}),
    contentVerdict: verification.contentVerdict, edgeVerdict: verification.edgeVerdict,
    verifiedPages: verification.summary.pages, verifiedAssets: verification.summary.assets,
    verificationSha256: sha256(Buffer.from(stable(verification))), workflowUrl: current.workflowUrl, publicSafe: true,
  });
  const receipt = { ...current, ...appended.row, leaves: current.leaves, verification };
  prepared?.revalidate();
  writeArtifacts({ receipt, rows: appended.rows, output, historyOutput, continuityOutput });
  console.log(`build-content-release-receipt: verified ${receipt.receiptId.slice(0, 12)} · ${verification.summary.pages} pages · ${verification.summary.assets} assets`);
}

function selfTest() {
  const one = appendRow('', { type: 'candidate', generatedAt: 'T', pathSetSha256: 'a' });
  const two = appendRow(`${JSON.stringify(one.row)}\n`, { type: 'verified', generatedAt: 'U', pathSetSha256: 'a' });
  const repeat = appendRow('', { type: 'candidate', generatedAt: 'T', pathSetSha256: 'a' });
  const ok = one.row.previousReceiptId === null && two.row.previousReceiptId === one.row.receiptId && two.rows.length === 2 && repeat.row.receiptId === one.row.receiptId;
  console.log(`build-content-release-receipt: self-test ${ok ? 'passed' : 'failed'}`);
  if (!ok) process.exit(1);
}

const isDirect = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isDirect) try {
  if (argv.includes('--self-test')) selfTest();
  else if (argv.includes('--finalize')) finalize();
  else initial();
} catch (error) {
  console.error(`build-content-release-receipt: ${error.message}`);
  process.exit(1);
}
