#!/usr/bin/env node
/**
 * rehearse-desk-report.mjs: write Studio reports for published stories without
 * publishing anything. Prints the result so a person can read what the real
 * model produces before the scheduled editions depend on it.
 *
 *   node scripts/rehearse-desk-report.mjs --workers-ai|--subscription-cli --story <date>/<slug> [--story ...] [--out <dir>]
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { fetchSource, stripPageChrome } from './news-draft-edition.mjs';
import { selectedAuthoringRoute, selectedAuthoringInference } from './author-news-edition.mjs';
import { evidencePack, writeReport } from './lib/desk-report-author.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const stories = args.flatMap((a, i) => (a === '--story' ? [args[i + 1]] : []));
const out = args.includes('--out') ? args[args.indexOf('--out') + 1] : null;
const route = selectedAuthoringRoute(args);
if (!stories.length || stories.length > 4 || route === 'legacy-hetzner' || stories.some((s) => !/^\d{4}-\d{2}-\d{2}\/[a-z0-9-]+$/.test(s || ''))) {
  console.error('Usage: --workers-ai|--subscription-cli --story <date>/<slug> (1 to 4 stories) [--out <dir>]');
  process.exit(2);
}
const base = selectedAuthoringInference(args);
let neurons = 0;
const infer = async (options) => { const r = await base(options); neurons += r?.usage?.neurons || 0; console.log(`  model call: ${r?.state || 'ok'} · ${String(r?.content || '').length} characters · begins ${String(r?.content || '').slice(0, 500).replace(/\s+/g, ' ')}`); return r; };

let written = 0;
for (const ref of stories) {
  const [date, slug] = ref.split('/');
  const story = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/news-desk/days', `${date}.json`), 'utf8')).stories.find((s) => s.slug === slug);
  if (!story) { console.error(`✗ ${ref}: not published`); continue; }
  const sources = await Promise.all([...new Set(story.facts.map((f) => f.sourceUrl))].slice(0, 4).map((url) => fetchSource(url)));
  for (const s of sources.filter((x) => !x.ok)) console.log(`  ⚠ ${s.url}: ${s.reason}`);
  const evidence = evidencePack(sources, { facts: story.facts, clean: stripPageChrome });
  const { report: _ignored, ...plain } = story;
  const started = Date.now();
  const result = await writeReport({ story: plain, date, evidence, infer, route, onProblems: (stage, list) => console.log(`  ${stage}: ${list.length} problem(s)${list.slice(0, 8).map((p) => `\n    - ${p.where}: ${p.problem}`).join('')}`) });
  console.log(`\n${result.ok ? '✓' : '✗'} ${ref}: ${evidence.length} evidence sentences, ${result.calls} calls, ${Math.round((Date.now() - started) / 1000)} s, ${result.ok ? `${result.words} words, ${result.removed} removed` : result.reason}`);
  if (!result.ok) continue;
  written += 1;
  console.log(`RECAP ${result.report.recap}`);
  for (const s of result.report.sections) { console.log(`\n[${s.id}] ${s.heading}`); s.paragraphs.forEach((p) => console.log(`  ${p.text} (${p.sources.length})`)); }
  for (const t of result.report.timeline || []) console.log(`  ${t.date}: ${t.text}`);
  if (out) { fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(path.join(out, `${slug}.json`), `${JSON.stringify(result.report, null, 1)}\n`); }
}
console.log(`\nrehearse-desk-report: ${written}/${stories.length} written${neurons ? `, ${Math.round(neurons)} neurons` : ''}. Nothing was published.`);
if (!written) process.exitCode = 3;
