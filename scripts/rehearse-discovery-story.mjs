#!/usr/bin/env node
/**
 * rehearse-discovery-story.mjs — S423. Write real Discovery records with the Desk's
 * own model and print them. It never promotes, commits or publishes: the drafts stay
 * in an ignored folder of a throwaway runner.
 *
 *   node scripts/rehearse-discovery-story.mjs [--date YYYY-MM-DD] [--count 1..3]
 */
import fs from 'node:fs';
import path from 'node:path';
import { prepareDiscovery } from './news-draft-edition.mjs';
import { authorDraft, selectedAuthoringInference } from './author-news-edition.mjs';
import { DISCOVERY_LAUNCH_SLUG } from './lib/discovery-desk.mjs';

const arg = (name, fallback) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : fallback; };
const start = arg('--date', new Date().toISOString().slice(0, 10)), count = Number(arg('--count', '1'));
if (!/^\d{4}-\d{2}-\d{2}$/.test(start || '') || ![1, 2, 3].includes(count)) { console.error('--date must be YYYY-MM-DD and --count 1 to 3'); process.exit(1); }

const stories = [{ slug: DISCOVERY_LAUNCH_SLUG, section: 'discovery', discovery: { launch: true } }];
let passed = 0;
for (let n = 0; n < count; n += 1) {
  const date = new Date(Date.parse(start) + n * 86_400_000).toISOString().slice(0, 10);
  const directory = path.resolve('.cache/discovery-rehearsal', `${Date.now()}-${n}`);
  const prepared = await prepareDiscovery({ date, edition: 'latenight', scoped: true, config: { launched: true }, stories, directory });
  if (prepared !== true) { console.error(`${date}: no Discovery draft was prepared`); continue; }
  const draft = JSON.parse(fs.readFileSync(path.join(directory, fs.readdirSync(directory)[0]), 'utf8'));
  const result = await authorDraft(draft, { attempts: 3, dryRun: true, infer: selectedAuthoringInference(['--workers-ai']) });
  if (!result.ok) { console.error(`${date} NOT PUBLISHABLE (${result.state}): ${result.reason}`); continue; }
  const { story } = result.draft;
  passed += 1; stories.push({ ...story, date });
  console.log(`${date} PUBLISHABLE on attempt ${result.attempt} · ${result.model}\n${JSON.stringify({ discovery: story.discovery, headline: story.headline, hook: story.hook, tldr: story.tldr, body: story.body, stances: story.stances.map((s) => `${s.personaId}: ${s.position}`), memeLine: story.memeLine.text }, null, 2)}`);
}
console.log(`Discovery rehearsal: ${passed} of ${count} publishable`);
if (passed < count) process.exitCode = 1;
