#!/usr/bin/env node
// @verification-scope release
// Requires the installed staging receipt and pinned operator browser. Both
// standard test suites exercise the comparison logic with local fixtures.
// Advisory only. No sign-in windows, provider requests, receipt writes or publishing.
import fs from 'node:fs';
import path from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { fileURLToPath } from 'node:url';
import { ROOT, hash, readDescriptor, readOwned, readRef } from './lib/current-stage-install-contract.mjs';
import { CURRENT_RUNTIME_PREFIX } from './lib/current-stage-admission.mjs';
import { CURRENT_NATIVE_SCOPE } from './lib/current-stage-native-contract.mjs';
import { currentReadback, verifiedInstallationBracket } from './lib/current-stage-install-readback.mjs';
import { admitCurrentStageInstallation } from './lib/current-stage-install-runtime.mjs';
import { validatePublisherPolicy } from './lib/isolated-staging-contract.mjs';
import { verifyFrozenSource, validateCurrentRuntimeBindings, validateSelectedProtectedBroker } from './lib/isolated-staging-evidence.mjs';

const bindingFile = CURRENT_RUNTIME_PREFIX + 'INSTALLATION_BINDING.json';
const roles = ['member', 'investor'];

export function summarizeAttempt(row, source, role) {
  if (!roles.includes(role) || row?.scope !== CURRENT_NATIVE_SCOPE ||
      row.sourceCommit !== source || row.audience !== role ||
      !Number.isFinite(Date.parse(row.finishedAt))) return null;
  let stage = 'incomplete';
  if (row.completed === true) stage = 'completed';
  else if (row.observations?.samePageCallbackObserved === false) stage = 'before callback';
  else if (row.observations?.edgeCompatibilityIdentityMatched === false) stage = 'identity verification';
  else if (row.accountChoiceVerified === true) stage = 'after account selection';
  return { role, stage, timedOut: row.failure === 'current-stage-native:ordinary-browser-timeout' };
}

// Select one attempt. Never join a member receipt to an older investor run.
function recentAttempt(source) {
  const base = '.cache/current-stage-native/' + source;
  const directory = path.join(ROOT, base);
  if (!fs.existsSync(directory)) return [];
  const attempts = [];
  for (const dir of fs.readdirSync(directory, { withFileTypes: true })) {
    if (!dir.isDirectory() || !/^[0-9a-f]{32}$/.test(dir.name)) continue;
    const rows = [];
    let time = 0;
    for (const role of roles) {
      const file = base + '/' + dir.name + '/' + role + '-RECEIPT.json';
      if (!fs.existsSync(path.join(ROOT, file))) continue;
      const row = JSON.parse(readOwned(file, 1048576));
      const summary = summarizeAttempt(row, source, role);
      if (summary) {
        rows.push(summary);
        time = Math.max(time, Date.parse(row.finishedAt));
      }
    }
    if (rows.length) attempts.push({ time, rows });
  }
  return attempts.sort((a, b) => b.time - a.time)[0]?.rows ?? [];
}

export function compareInstallation(expected, observed) {
  const missing = [];
  for (const [key, value] of [
    ['sourceGraphSha256', observed.host.sourceGraphSha256],
    ['fullInventorySha256', observed.host.staticInventory.sha256],
    ['backendSourceClosureSha256', observed.host.backend.sourceClosureSha256],
    ['workerVersionId', observed.worker.workerVersionId],
    ['workerResourcesSha256', observed.worker.resourcesSha256],
  ]) {
    if (!expected[key] || expected[key] !== value) missing.push(key);
  }
  return missing;
}

// Diagnostic only. Admission requires the independently verified live pair.
// Never include server paths, configuration contents or file identities in the report.
function changedTimestampCount(before, after) {
  const sha = value => typeof value === 'string' && /^[0-9a-f]{64}$/.test(value);
  const unsigned = value => typeof value === 'string' && /^\d+$/.test(value);
  const graph = host => host?.sourceGraph && typeof host.sourceGraph === 'object' &&
    !Array.isArray(host.sourceGraph) && sha(host.sourceGraphSha256);
  if (!graph(before) || !graph(after) || before.sourceGraphSha256 === after.sourceGraphSha256) return 0;
  for (const key of ['adaptedConfigSha256', 'liveConfigSha256']) {
    if (!sha(before[key]) || before[key] !== after[key]) return 0;
  }
  const files = Object.keys(before.sourceGraph);
  if (files.length !== Object.keys(after.sourceGraph).length) return 0;
  let changed = 0;
  for (const file of files) {
    if (!Object.hasOwn(after.sourceGraph, file)) return 0;
    const previous = before.sourceGraph[file], current = after.sourceGraph[file];
    for (const row of [previous, current]) {
      // Readback identity order is device, inode, mode, uid, gid, size, mtime, ctime, links.
      const id = row?.identity;
      if (!sha(row?.sha256) || !Array.isArray(id) || id.length !== 9 ||
          ![0, 1, 6, 7].every(i => unsigned(id[i])) ||
          ![2, 3, 4, 5, 8].every(i => Number.isSafeInteger(id[i]) && id[i] >= 0)) return 0;
    }
    if (isDeepStrictEqual(previous, current)) continue;
    const identity = previous.identity.slice();
    identity.splice(6, 2, current.identity[6], current.identity[7]);
    if (!isDeepStrictEqual({ ...previous, identity }, current)) return 0;
    changed++;
  }
  return changed;
}

export function describeInstallationDrift(drift, installed, observed) {
  if (drift.length === 1 && drift[0] === 'sourceGraphSha256') {
    const count = changedTimestampCount(installed, observed);
    if (count) {
      const files = count === 1 ? 'one configuration file' : count + ' configuration files';
      return `Only timestamps differ in the staging server configuration (${files}). The original snapshot no longer matches. Verify a fresh staging installation before requesting sign-in.`;
    }
  }
  return 'Requalify the changed staging installation before sign-in.';
}

export function describeBlocker(error, step) {
  switch (error?.message) {
    case 'current-stage-install:current-source-installation-runtime-bracket':
      return 'The server environment changed. Requalify staging before opening Chrome.';
    case 'current-stage-install:actual-stage-roles-unexpired':
      return 'Renew and verify staging access roles. Both must remain valid for more than ten minutes.';
    case 'current-stage-install:reference-drift':
      return 'Compare the pinned runtime files and installation receipts. Requalify any changed inputs before sign-in.';
    case 'current-stage-install:worker-metadata-timeout':
      return 'Worker metadata did not arrive within 15 seconds. Check connectivity and retry.';
    case 'current-stage-install:worker-modules-stalled':
      return 'The Worker module download stalled for 15 seconds. Check connectivity and retry.';
    case 'current-stage-install:worker-modules-timeout':
      return 'The Worker module download exceeded 45 seconds. Check connectivity and retry.';
    case 'current-stage-install:current-host-read-only-transport':
      return 'Staging readback failed. Check host availability and the installed root.';
    default:
      return step + '.';
  }
}

async function check(live) {
  const report = { live, readyForManualSignin: false, authenticated: false, blockers: [] };
  let step = 'Read the local installation binding';
  try {
    const bytes = readOwned(bindingFile);
    const binding = JSON.parse(bytes);
    if (!/^[a-f0-9]{40}$/.test(binding.sourceCommit)) throw Error();
    report.source = binding.sourceCommit;
    report.lastRecordedAttempt = recentAttempt(report.source);
    const runtimeBindings = { installation: { file: bindingFile, sha256: hash(bytes) } };
    validateCurrentRuntimeBindings(ROOT, runtimeBindings);
    const result = JSON.parse(readRef(binding.result));
    if (result.sourceCommit !== report.source) throw Error();
    step = 'Verify the installed release descriptor';
    const descriptor = readDescriptor(binding.executionDescriptorSha256);
    if (descriptor.sourceCommit !== binding.sourceCommit) throw Error();
    if (live) {
      step = 'Verify the staging host, Worker and backend';
      const native = JSON.parse(readRef(result.nativeReceipt));
      const preimage = JSON.parse(readRef(result.preimage));
      const options = {expectedRoot: native.deploy.remoteRoot, retainedRoot: preimage.host.origin.root};
      const observed = await currentReadback(descriptor, options);
      const installed = JSON.parse(readRef(result.post)).after.host;
      report.drift = compareInstallation({
        ...result.expectedBracket, sourceGraphSha256: installed.sourceGraphSha256,
      }, observed);
      if (report.drift.length === 1 && report.drift[0] === 'sourceGraphSha256') {
        const confirmation = await currentReadback(descriptor, options);
        try {
          const {changedFiles} = verifiedInstallationBracket({sourceCommit: report.source}, installed,
            observed, confirmation, descriptor.migrationReceipt.sha256, result.expectedBracket, 'readiness-drift');
          report.verifiedTimestampChanges = changedFiles;
        } catch {
          report.blockers.push('The two live staging checks did not verify the installed configuration. Recheck staging before signing in.');
        }
      } else if (report.drift.length) {
        report.blockers.push(describeInstallationDrift(report.drift, installed, observed.host));
      }
    }
    step = 'Restore the exact compiled checkout for the installed source';
    const frozen = verifyFrozenSource(ROOT, report.source, { candidateArtifact: 'compiled-build' });
    step = 'Check the approved browser and release verifier';
    const policy = validatePublisherPolicy(JSON.parse(readOwned('config/isolated-staging-admission.json')));
    validateSelectedProtectedBroker(ROOT, policy);
    if (live && !report.blockers.length) {
      // Reuse the native admission checks. Discard the one-use capability.
      step = 'Recheck installation evidence and browser runtime';
      await admitCurrentStageInstallation({ root: ROOT, frozen, runtimeBindings, descriptor: policy.currentStage.nativeProducer });
      report.readyForManualSignin = true;
    }
  } catch (error) {
    report.blockers.push(describeBlocker(error, step));
  }
  if (!live) report.blockers.push('Run again with --live to verify staging.');
  report.next = report.readyForManualSignin
    ? 'Start the native release check only when both roles are available. Sign in twice with the same account per role, member first, then investor. Use only the provider window.'
    : 'Resolve the blockers before opening a sign-in window.';
  console.log(JSON.stringify(report, null, 2));
  if (!report.readyForManualSignin) process.exitCode = 1;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv.length === 3 && ['--local', '--live'].includes(process.argv[2])) {
    await check(process.argv[2] === '--live');
  } else {
    console.log('Usage: node scripts/check-signin-readiness.mjs --local | --live');
    if (process.argv.length > 2 && process.argv[2] !== '--help') process.exitCode = 2;
  }
}
