import test from 'node:test';
import assert from 'node:assert/strict';
import { compareInstallation, describeBlocker, summarizeAttempt } from '../scripts/check-signin-readiness.mjs';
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
