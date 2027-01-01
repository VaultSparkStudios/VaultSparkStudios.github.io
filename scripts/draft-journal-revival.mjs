#!/usr/bin/env node
/**
 * Monthly draft-only Signal Log revival. Advisory inference proposes prose;
 * this script never writes outside journal/_drafts and never publishes.
 *
 * It uses the Desk's free Workers AI route. When no draft is written the run
 * fails: the December 2026 run reported success after producing nothing.
 */
import fs from 'node:fs';
import path from 'node:path';
import { workersAiJson } from './lib/desk-workers-ai.mjs';

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, 'journal', '_drafts');
const month = new Date().toISOString().slice(0, 7);
const OUT = path.join(OUT_DIR, 'revival-' + month + '.md');

function sourceSnapshot() {
  const intel = JSON.parse(fs.readFileSync(path.join(ROOT, 'api', 'public-intelligence.json'), 'utf8'));
  return {
    generatedAt: intel.generatedAt,
    session: intel.project?.currentSession || null,
    focus: intel.project?.currentFocus || '',
    shipped: (intel.pulse?.shipped || []).slice(0, 8),
    now: (intel.pulse?.now || []).slice(0, 6),
  };
}

export function renderDraft(content, source) {
  return [
    '---',
    'status: draft-for-human-review',
    'publish: false',
    'month: ' + month,
    'sourceGeneratedAt: ' + source.generatedAt,
    'sourceSession: ' + source.session,
    'generatedBy: scripts/draft-journal-revival.mjs',
    '---',
    '',
    '# Signal Log revival — ' + month,
    '',
    '> Draft only. This file is never part of the public build until a person deliberately promotes and edits it.',
    '',
    content.trim(),
    '',
    '## Source ledger',
    '',
    '- Current focus: ' + source.focus,
    ...source.shipped.map((item) => '- Shipped: ' + item),
    ...source.now.map((item) => '- In motion: ' + item),
    '',
  ].join('\n');
}

async function main() {
  const source = sourceSnapshot();
  const env = process.env;
  const result = await workersAiJson({
    account: env.CLOUDFLARE_ACCOUNT_ID, token: env.DESK_WORKERS_AI_TOKEN,
    freeConfirmed: env.DESK_WORKERS_AI_FREE_CONFIRMED === 'Workers Free',
    maxTokens: 2048,
    temperature: 0.35,
    schema: { type: 'object', additionalProperties: false, required: ['draft'], properties: { draft: { type: 'string', description: 'The complete entry in Markdown, 500 to 800 words.' } } },
    messages: [{ role: 'user', content: 'Draft a 500–800 word monthly Signal Log entry from only this JSON. Be specific, reflective, proprietary-first, and mark uncertainty. Do not invent. JSON:\n' + JSON.stringify(source) }],
  });
  if (!result.ok) {
    console.error('::error title=Signal Log draft missing::' + result.state + '; no draft was written');
    process.exitCode = 1;
    return;
  }
  const draft = String(JSON.parse(result.content).draft || '').trim();
  const words = draft.split(/\s+/).filter(Boolean).length;
  if (words < 250) {
    console.error('::error title=Signal Log draft missing::the answer held ' + words + ' words; no draft was written');
    process.exitCode = 1;
    return;
  }
  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.writeFileSync(OUT, renderDraft(draft, source));
  console.log('draft-journal-revival: wrote review-only artifact ' + path.relative(ROOT, OUT));
}

if (process.argv.includes('--self-test')) {
  const rendered = renderDraft('Grounded draft.', { generatedAt: '2026-08-01T00:00:00Z', session: 1, focus: 'x', shipped: ['y'], now: [] });
  if (!rendered.includes('publish: false') || !rendered.includes('status: draft-for-human-review')) throw new Error('draft-only contract failed');
  console.log('draft-journal-revival: self-test passed');
} else {
  main().catch((error) => { console.error(error); process.exit(1); });
}
