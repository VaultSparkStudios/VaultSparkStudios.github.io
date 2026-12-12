#!/usr/bin/env node
/**
 * rehearse-discovery-story.mjs — S423. Write one real Discovery record with the
 * Desk's own model and print it. It never promotes, commits or publishes: the draft
 * stays in the ignored draft cache of a throwaway runner.
 *
 *   node scripts/rehearse-discovery-story.mjs [--date YYYY-MM-DD]
 */
import fs from 'node:fs';
import path from 'node:path';
import { prepareDiscovery } from './news-draft-edition.mjs';
import { authorDraft, selectedAuthoringInference } from './author-news-edition.mjs';
import { DISCOVERY_LAUNCH_SLUG } from './lib/discovery-desk.mjs';

const i = process.argv.indexOf('--date');
const date = i > 0 ? process.argv[i + 1] : new Date().toISOString().slice(0, 10);
if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '')) { console.error('--date must be YYYY-MM-DD'); process.exit(1); }
const directory = path.resolve('.cache/discovery-rehearsal');
fs.rmSync(directory, { recursive: true, force: true });

const stories = [{ slug: DISCOVERY_LAUNCH_SLUG, section: 'discovery', discovery: { launch: true } }];
if (!await prepareDiscovery({ date, edition: 'latenight', scoped: true, config: { launched: true }, stories, directory })) { console.error('No Discovery draft was prepared'); process.exit(1); }
const draft = JSON.parse(fs.readFileSync(path.join(directory, fs.readdirSync(directory)[0]), 'utf8'));
const result = await authorDraft(draft, { attempts: 3, dryRun: true, infer: selectedAuthoringInference(['--workers-ai']) });
if (!result.ok) { console.error(`Not publishable (${result.state}): ${result.reason}`); process.exit(1); }
const { story } = result.draft;
console.log(`Publishable on attempt ${result.attempt} · ${result.model}\n${JSON.stringify({ discovery: story.discovery, headline: story.headline, hook: story.hook, tldr: story.tldr, body: story.body, stances: story.stances.map((s) => `${s.personaId}: ${s.position}`), memeLine: story.memeLine.text }, null, 2)}`);
