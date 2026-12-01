import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { classifyPath } from '../check-content-hotfix-gate.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const rules = JSON.parse(fs.readFileSync(path.join(ROOT, 'config/desk-content-paths.json'), 'utf8'));
const exact = new Set(rules.exact);
const patterns = rules.patterns.map((value) => new RegExp(value));

export function isDeskContentPath(value) {
  const rel = String(value || '').replaceAll('\\', '/');
  return classifyPath(rel) === 'content' && (exact.has(rel) || patterns.some((pattern) => pattern.test(rel)));
}

export function deskContentPartition(paths) {
  const normalized = [...new Set((paths || []).map((value) => String(value).replaceAll('\\', '/')))].sort();
  const promotable = normalized.filter(isDeskContentPath);
  return {
    promotable,
    withheld: normalized.filter((value) => !isDeskContentPath(value)),
    deployable: promotable.includes('index.html') && promotable.includes('news/index.html'),
  };
}

export function selfTestDeskContentPaths() {
  const allow = ['index.html', 'news/index.html', 'news/2026-09-30/story/index.html', 'news/archive/index.html', 'news/archive/2026-09/index.html', 'news/personas/rex/index.html', 'news/personas/rex/page/1/index.html', 'news/personas/rex/page/16/index.html', 'news/directors-report/index.html', 'assets/desk-personas/rex.webp', 'assets/news-desk.css', 'assets/og/og-news-archive-2026-09.png', 'assets/og/news/2026-09-30--story--meme--640.avif', 'api/news-desk-feed.json', 'api/news-desk-search.json', 'api/news-desk-search-2026-10.json', 'api/news-desk-claims.ndjson', 'api/news-visual-receipts.json', 'sitemap.xml'];
  const deny = ['auth/index.html', 'membership/index.html', 'assets/app.js', 'assets/desk-personas/rex.js', 'news/archive/../../auth/index.html', 'news/personas/../../auth/index.html', 'sw.js', '_headers', 'api/security-posture.json', 'news/2026-09-30/story/critique.js', 'news/2026-09-30/story/other.json', 'news/2026-09-30/../critique.json', 'news/personas/rex/page/0/index.html', 'news/personas/rex/page/01/index.html', 'news/personas/rex/page/-1/index.html', 'news/personas/rex/page/1.5/index.html', 'news/personas/rex/page/1/index.js', 'news/personas/rex/page/1/../index.html', 'news/personas/rex/page/1/index.html/extra', 'news/../../auth/index.html', 'data/news-desk/art/story.png'];
  for (const value of allow) if (!isDeskContentPath(value)) throw new Error(`Desk path rejected: ${value}`);
  for (const value of deny) if (isDeskContentPath(value)) throw new Error(`Desk path allowed: ${value}`);
  const critique = 'news/2026-09-30/story/critique.json';
  if (!patterns.some(pattern => pattern.test(critique))) throw new Error('Published critique path pattern missing');
  for (const value of ['news/2026-09-30/story/critique.js', 'news/2026-09-30/story/other.json', 'news/2026-09-30/../critique.json']) if (patterns.some(pattern => pattern.test(value))) throw new Error(`Overbroad critique pattern: ${value}`);
  return allow.length + deny.length + 4;
}
