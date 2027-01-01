#!/usr/bin/env node
// CANON-042. Run for each rendered footer against the project's route inventory.
// node scripts/check-footer-completeness.mjs --manifest docs/footer-manifest.json --json
// Format, evidence and examples in docs/BRANDING_PROTOCOL.md.

import './lib/help-inert.mjs';
import { readFileSync, existsSync } from 'node:fs';
import { verifyFooterCompleteness } from './lib/footer-completeness.mjs';

const args = process.argv.slice(2);
const JSON_OUT = args.includes('--json');
const mIdx = args.indexOf('--manifest');
const manifestPath = mIdx >= 0 ? args[mIdx + 1] : null;

if (!manifestPath) {
  console.error('usage: node scripts/check-footer-completeness.mjs --manifest <path.json> [--json]');
  console.error('  manifest: { publicPages:[], headerLinks:[], footerLinks:[], footerOnly?:[], legalPages?:[] }');
  process.exit(2);
}
if (!existsSync(manifestPath)) {
  console.error(`✗ manifest not found: ${manifestPath}`);
  process.exit(2);
}

let manifest;
try { manifest = JSON.parse(readFileSync(manifestPath, 'utf8')); }
catch (e) { console.error(`✗ cannot parse manifest: ${e.message}`); process.exit(2); }

const result = verifyFooterCompleteness(manifest);

if (JSON_OUT) {
  console.log(JSON.stringify(result, null, 2));
} else if (result.ok) {
  console.log(`✓ footer-completeness: ${result.detail}`);
} else {
  console.log(`⛔ footer-completeness: ${result.detail}`);
  if (result.missingHeaderLinks.length) {
    console.log(`   header destinations missing from footer: ${result.missingHeaderLinks.join(', ')}`);
  }
  if (result.missingFooterOnlyLinks.length) {
    console.log(`   footer-only/legal links missing from footer: ${result.missingFooterOnlyLinks.join(', ')}`);
  }
  if (result.missingPublicPages.length) console.log('   missing public pages: ' + result.missingPublicPages.slice(0,20).join(', '));
  console.log('   Check footer Resources, every direct header link and legal links against the public route inventory (CANON-042).');
}

process.exit(result.ok ? 0 : 1);
