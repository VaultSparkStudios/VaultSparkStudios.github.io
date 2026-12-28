import test from 'node:test';
import assert from 'node:assert/strict';
import { compareInstallation, describeBlocker, describeInstallationDrift, summarizeAttempt } from '../scripts/check-signin-readiness.mjs';
import { CURRENT_NATIVE_SCOPE } from '../scripts/lib/current-stage-native-contract.mjs';

test('sign-in hints report only the selected role and source, without account data', () => {
  const row = { scope: CURRENT_NATIVE_SCOPE, sourceCommit: 'abc', audience: 'member',
    finishedAt: new Date().toISOString(), failure: 'current-stage-native:ordinary-browser-timeout',
    observations: { samePageCallbackObserved: false, subjectDigest: 'private' } };
  assert.equal(summarizeAttempt(row, 'other', 'member'), null);
  assert.equal(summarizeAttempt(row, 'abc', 'investor'), null);
  assert.deepEqual(summarizeAttempt(row, 'abc', 'member'), {role:'member', stage:'before callback', timedOut:true});
  row.observations = { samePageCallbackObserved: true, edgeCompatibilityIdentityMatched: false };
  assert.equal(summarizeAttempt(row, 'abc', 'member').stage, 'identity verification');
  row.observations = {};
  assert.equal(summarizeAttempt(row, 'abc', 'member').stage, 'incomplete');
});

test('stale installation fields remain separate and missing values fail closed', () => {
  const expected = {fullInventorySha256:'files', backendSourceClosureSha256:'backend', workerVersionId:'id', workerResourcesSha256:'resources'};
  const live = {host:{ staticInventory:{sha256:'files'},backend:{sourceClosureSha256:'backend'} },worker:{workerVersionId:'id',resourcesSha256:'resources'}};
  assert.deepEqual(compareInstallation(expected, live), ['sourceGraphSha256']);
  expected.sourceGraphSha256 = 'installed';
  live.host.sourceGraphSha256 = 'replaced';
  assert.deepEqual(compareInstallation(expected, live), ['sourceGraphSha256']);
  live.host.sourceGraphSha256 = 'installed';
  assert.deepEqual(compareInstallation(expected, live), []);
  live.host.staticInventory.sha256 = 'other';
  delete live.worker.workerVersionId;
  assert.deepEqual(compareInstallation(expected, live), ['fullInventorySha256', 'workerVersionId']);
});

function serverSnapshot() {
  const row = () => ({ sha256: 'a'.repeat(64), identity: ['1', '2', 33188, 0, 0, 150, '101', '102', 1] });
  return {
    sourceGraph: { privateFile: row(), anotherPrivateFile: row() },
    sourceGraphSha256: 'b'.repeat(64), adaptedConfigSha256: 'c'.repeat(64), liveConfigSha256: 'd'.repeat(64),
  };
}

test('metadata-only server drift still blocks sign-in and never exposes paths or hashes', () => {
  const before = serverSnapshot(), after = serverSnapshot();
  const drift = ['sourceGraphSha256'];
  after.sourceGraphSha256 = 'e'.repeat(64);
  after.sourceGraph.privateFile.identity[6] = '303';
  const saved = structuredClone(after);
  const reason = describeInstallationDrift(drift, before, after);
  assert.match(reason, /Only timestamps.*one configuration file.*fresh staging installation/);
  assert.doesNotMatch(reason, /private|[a-f0-9]{10}/i);
  assert.deepEqual(before, serverSnapshot());
  assert.deepEqual(after, saved);
  after.sourceGraph.anotherPrivateFile.identity[7] = '304';
  assert.match(describeInstallationDrift(drift, before, after), /2 configuration files/);
  assert.match(describeInstallationDrift([...drift, 'workerVersionId'], before, after), /Requalify/);
});

test('unknown, incomplete or additional changes cannot be described as timestamps alone', () => {
  const before = serverSnapshot();
  const mutations = [
    after => { delete after.sourceGraph; },
    after => { after.sourceGraphSha256 = before.sourceGraphSha256; },
    after => { delete after.liveConfigSha256; },
    after => { after.adaptedConfigSha256 = '0'.repeat(64); },
    after => { after.liveConfigSha256 = '1'.repeat(64); },
    after => { after.sourceGraph.anotherPrivateFile.sha256 = '3'.repeat(64); },
    after => { delete after.sourceGraph.anotherPrivateFile; },
    after => { after.sourceGraph.third = after.sourceGraph.privateFile; },
    after => { after.sourceGraph.third = after.sourceGraph.privateFile; delete after.sourceGraph.privateFile; },
    after => { after.sourceGraph.privateFile.identity.pop(); },
    after => { after.sourceGraph.privateFile.identity[7] = null; },
    after => { after.sourceGraph.privateFile.unexpected = true; },
    ...[0, 1, 2, 3, 4, 5, 8].map(i => after => { after.sourceGraph.privateFile.identity[i] = i < 2 ? '42' : 42; }),
  ];
  for (const mutate of mutations) {
    const after = serverSnapshot();
    after.sourceGraphSha256 = 'e'.repeat(64);
    after.sourceGraph.privateFile.identity[6] = '333';
    mutate(after);
    const reason = describeInstallationDrift(['sourceGraphSha256'], before, after);
    assert.match(reason, /Requalify the changed staging installation/);
  }
});

test('role expiry is actionable and unexpected diagnostics stay private', () => {
  assert.match(describeBlocker(Error('current-stage-install:current-source-installation-runtime-bracket'), 'Check'), /Requalify staging/);
  assert.match(describeBlocker(Error('current-stage-install:actual-stage-roles-unexpired'), 'Check'), /Renew/);
  assert.equal(describeBlocker(Error('private'), 'Check'), 'Check.');
});

test('the preflight distinguishes a stalled Worker transfer from changed evidence', () => {
  for (const code of ['worker-modules-stalled', 'worker-modules-timeout', 'worker-metadata-timeout']) {
    const detail = describeBlocker(Error('current-stage-install:' + code), 'Check');
    assert.match(detail, /Worker/);
    assert.match(detail, /retry/i);
    assert.doesNotMatch(detail, /restore|requalify/i);
  }
  assert.match(describeBlocker(Error('current-stage-install:reference-drift'), 'Check'), /pinned/i);
});
