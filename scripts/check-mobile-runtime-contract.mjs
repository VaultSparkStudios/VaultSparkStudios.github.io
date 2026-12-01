#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { validateReceipt, validateRecords } = require('./lib/mobile-runtime-contract.cjs');
const { captureCurrentCaseScreenshot } = require('./lib/mobile-audit-capture.cjs');
const root = process.cwd();

async function selfTest() {
  const pages = [{ id: 'a', url: '/a/' }, { id: 'b', url: '/b/' }];
  const viewports = [{ name: 'small', width: 360, height: 640 }];
  const good = pages.map((page) => ({ ...page, viewport: 'small', issues: [] }));
  if (validateRecords(good, pages, viewports).length) throw new Error('complete clean matrix rejected');
  if (!validateRecords(good.slice(1), pages, viewports).some((error) => error.includes('missing matrix cell'))) throw new Error('incomplete matrix accepted');
  const bad = structuredClone(good); bad[0].issues.push({ severity: 'P1', type: 'target' });
  if (!validateRecords(bad, pages, viewports).some((error) => error.includes('P1 target'))) throw new Error('P1 accepted');
  const temporary = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-mobile-current-shot-'));
  const file = path.join(temporary, 'retained.png');
  try {
    fs.writeFileSync(file, 'old-pixel-fixture');
    let calls = 0;
    const skipped = await captureCurrentCaseScreenshot({ requested: false, file, capture: async () => { calls++; fs.writeFileSync(file, 'unexpected'); } });
    assert.equal(skipped, null); assert.equal(calls, 0); assert.equal(fs.readFileSync(file, 'utf8'), 'old-pixel-fixture');
    const failed = await captureCurrentCaseScreenshot({ requested: true, file, capture: async () => { calls++; throw new Error('synthetic screenshot failure'); } });
    assert.equal(failed, null); assert.equal(calls, 1); assert.equal(fs.readFileSync(file, 'utf8'), 'old-pixel-fixture');
    const fresh = await captureCurrentCaseScreenshot({ requested: true, file, capture: async () => { calls++; fs.writeFileSync(file, 'fresh-current-pixel-fixture'); } });
    assert.equal(fresh, file); assert.equal(calls, 2); assert.equal(fs.readFileSync(file, 'utf8'), 'fresh-current-pixel-fixture');
  } finally {
    const real = fs.realpathSync(temporary), tempRoot = fs.realpathSync(os.tmpdir());
    assert.equal(path.dirname(real), tempRoot); assert.ok(path.basename(real).startsWith('vs-mobile-current-shot-'));
    fs.rmSync(real, { recursive: true, force: true });
  }
  console.log('check-mobile-runtime-contract: self-test passed');
}

if (process.argv.includes('--self-test')) await selfTest();
else {
  const findingsPath = path.join(root, 'docs/mobile-audit/findings.jsonl');
  const receiptPath = path.join(root, 'docs/mobile-audit/receipt.json');
  const records = fs.readFileSync(findingsPath, 'utf8').trim().split(/\r?\n/).filter(Boolean).map(JSON.parse);
  const receipt = JSON.parse(fs.readFileSync(receiptPath, 'utf8'));
  const errors = validateReceipt(receipt, { root, records });
  if (errors.length) {
    console.error(`check-mobile-runtime-contract: FAIL (${errors.length})`);
    errors.forEach((error) => console.error(`  - ${error}`));
    process.exit(1);
  }
  console.log(`check-mobile-runtime-contract: passed · ${records.length}/${receipt.matrix.expectedProbes} cells · zero P0/P1`);
}
