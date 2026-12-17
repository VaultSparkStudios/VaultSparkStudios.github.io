#!/usr/bin/env node
/**
 * desk-report-check.mjs: capture sources for a Desk report and check the result.
 *
 *   --fetch <url> --out <file.json>           capture one article as plain text
 *   --check <report.json> --sources <dir>     check a report file against captures
 *   --corpus [--json]                         check every published report and vote
 *   --apply <dir> [--write]                   add checked reports to their stories
 *
 * A report file is { "date", "slug", "report" }. `--fetch` uses the Desk's own
 * user agent. A refusal is reported and never retried under another identity.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { extractArticleText } from './news-draft-edition.mjs';
import { validateReport, validateBallot, verifyExcerpts, reportWords, reportDepth, independentWords } from './lib/desk-report.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DAYS = path.join(ROOT, 'data', 'news-desk', 'days');
const UA = 'VaultSparkNewsDesk/1.0 (+https://vaultsparkstudios.com/news/)';
const arg = (name) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : null; };
const read = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
const dayFile = (date) => path.join(DAYS, `${date}.json`);

function captures(dir) {
  const map = new Map();
  for (const name of fs.readdirSync(dir).filter((f) => f.endsWith('.json'))) {
    const item = read(path.join(dir, name));
    if (item.url && item.text) map.set(item.url, item.text);
  }
  return map;
}

function checkFile(file, sourcesDir) {
  const entry = read(file);
  const day = read(dayFile(entry.date));
  const story = day.stories.find((s) => s.slug === entry.slug);
  if (!story) return { entry, errors: [`no published story ${entry.date}/${entry.slug}`] };
  const candidate = { ...story, report: entry.report };
  return { entry, day, story, errors: [...validateReport(candidate, { date: entry.date }), ...(sourcesDir ? verifyExcerpts(entry.report, captures(sourcesDir)) : [])] };
}

if (arg('--fetch')) {
  const url = arg('--fetch'), out = arg('--out');
  const res = await fetch(url, { headers: { 'user-agent': UA }, signal: AbortSignal.timeout(20_000) }).catch((e) => ({ ok: false, status: String(e.name || e) }));
  if (!res.ok) { console.error(`refused: ${res.status} ${url}`); process.exit(1); }
  const text = extractArticleText(await res.text());
  if (text.length < 500) { console.error(`too little text (${text.length} characters): ${url}`); process.exit(1); }
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, `${JSON.stringify({ url, capturedAt: new Date().toISOString(), text }, null, 1)}\n`);
  console.log(`captured ${text.length} characters`);
} else if (arg('--check')) {
  const { entry, errors } = checkFile(arg('--check'), arg('--sources'));
  for (const error of errors) console.error(`  - ${error}`);
  console.log(`${errors.length ? 'FAIL' : 'PASS'} ${entry.date}/${entry.slug}: ${reportWords(entry.report)} report words`);
  process.exit(errors.length ? 1 : 0);
} else if (arg('--apply')) {
  const dir = arg('--apply'), write = process.argv.includes('--write');
  let failed = 0;
  for (const name of fs.readdirSync(dir).filter((f) => f.endsWith('.report.json')).sort()) {
    const slug = name.replace('.report.json', '');
    const { entry, day, errors } = checkFile(path.join(dir, name), path.join(dir, slug));
    if (errors.length) { failed += 1; console.error(`FAIL ${slug}`); errors.forEach((e) => console.error(`  - ${e}`)); continue; }
    if (write) {
      day.stories = day.stories.map((s) => (s.slug === entry.slug ? { ...s, report: entry.report } : s));
      fs.writeFileSync(dayFile(entry.date), `${JSON.stringify(day, null, 2)}\n`);
    }
    console.log(`${write ? 'added' : 'ready'} ${entry.date}/${slug}: ${reportWords(entry.report)} words`);
  }
  process.exit(failed ? 1 : 0);
} else if (process.argv.includes('--corpus')) {
  const rows = [], errors = [];
  for (const name of fs.readdirSync(DAYS).filter((f) => f.endsWith('.json')).sort()) {
    const day = read(path.join(DAYS, name));
    for (const story of day.stories) {
      for (const error of [...validateReport(story, { date: day.date }), ...validateBallot(story)]) errors.push(`${day.date}/${story.slug} ${error}`);
      rows.push({ date: day.date, slug: story.slug, format: story.format || 'debate', depth: reportDepth(story), independentWords: independentWords(story) });
    }
  }
  if (process.argv.includes('--json')) console.log(JSON.stringify({ errors, rows }, null, 1));
  else {
    errors.forEach((e) => console.error(`  - ${e}`));
    const count = (depth) => rows.filter((r) => r.depth === depth).length;
    console.log(`desk-report-check: ${errors.length ? 'FAIL' : 'ok'} (${count('report')} full reports, ${count('brief')} briefs, ${count('none')} earlier stories without one)`);
  }
  process.exit(errors.length ? 1 : 0);
} else {
  console.error('usage: --fetch <url> --out <file> | --check <file> --sources <dir> | --apply <dir> [--write] | --corpus [--json]');
  process.exit(2);
}
