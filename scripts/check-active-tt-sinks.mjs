#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const MANIFEST = path.join(ROOT, '.cache', 'tt-active-local-sinks.json');

const legacyChecks = [
  {
    file: 'assets/hero-ticker.js',
    forbidden: ['root.innerHTML'],
    // A required literal call site pins this gate to a snapshot of the code, so a
    // legitimate refactor reads as a regression and the obvious repair is to
    // delete the line — which silently shrinks coverage. S356 split the ticker's
    // label and title into separate spans and this check went red on a call that
    // no longer exists. The durable contract is the mechanism, not the call list:
    // ticker text is only ever written through textContent, and no HTML sink
    // appears anywhere in the file.
    required: [
      'function replaceWithTickerLink(root, href, children)',
      'function appendTickerSpan(link, className, text, hidden)',
      'span.textContent = text;'
    ],
    forbiddenPattern: [
      { name: 'an HTML sink', re: /\b(?:innerHTML|outerHTML|insertAdjacentHTML|document\.write)\b/ }
    ]
  },
  {
    file: 'games/gridiron-gm/index.html',
    forbidden: [
      'el.innerHTML = commits.map',
      'el.innerHTML = \'<a class="stream-fallback"',
      'row.innerHTML = [1,2,3,4,5].map'
    ],
    required: [
      'function renderCommit(msg, rel)',
      'function renderFallback()',
      'el.appendChild(renderCommit(msg, rel))',
      'star.dataset.star=String(i)'
    ]
  },
  {
    file: 'leaderboards/index.html',
    forbidden: [
      'tb.innerHTML=d.slice(3).map',
      'tbody.innerHTML = rows.map',
      'tbody.innerHTML=sorted.map',
      'tb.innerHTML=teams.map',
      'tbody.innerHTML=rows.map'
    ],
    required: [
      'function appendLeaderboardRow(tbody,cells)',
      'clearRows(tbody);',
      'appendRankProgress(td,pct,nextName,rInfo.color)'
    ]
  }
];

function readText(rel) {
  return fs.readFileSync(path.join(ROOT, rel), 'utf8');
}

function nearLineContains(source, lineNumber, needle) {
  if (!needle) return false;
  const lines = source.split(/\r?\n/);
  if (!lineNumber) return lines.some((line) => line.includes(needle));
  const start = Math.max(0, lineNumber - 8);
  const end = Math.min(lines.length, lineNumber + 7);
  return lines.slice(start, end).some((line) => line.includes(needle));
}

function runLegacyChecks() {
  let failures = 0;
  for (const check of legacyChecks) {
    const src = readText(check.file);
    for (const needle of check.forbidden) {
      if (src.includes(needle)) {
        console.error(`[tt-active-sinks] forbidden pattern remains in ${check.file}: ${needle}`);
        failures += 1;
      }
    }
    for (const needle of check.required) {
      if (!src.includes(needle)) {
        console.error(`[tt-active-sinks] required DOM-safe marker missing in ${check.file}: ${needle}`);
        failures += 1;
      }
    }
    for (const rule of check.forbiddenPattern || []) {
      const hit = src.split(/\r?\n/).findIndex((line) => rule.re.test(line));
      if (hit >= 0) {
        console.error(`[tt-active-sinks] ${rule.name} reappeared in ${check.file}:${hit + 1}`);
        failures += 1;
      }
    }
  }
  return failures;
}

function runManifestChecks() {
  if (!fs.existsSync(MANIFEST)) {
    console.log('[tt-active-sinks] no active-local manifest yet; legacy guards only');
    return 0;
  }

  const manifest = JSON.parse(fs.readFileSync(MANIFEST, 'utf8'));
  const rows = Array.isArray(manifest.activeLocalRows) ? manifest.activeLocalRows : [];
  let failures = 0;
  for (const row of rows) {
    if (!row?.localPath || !row?.sinkNeedle) continue;
    const abs = path.join(ROOT, row.localPath);
    if (!fs.existsSync(abs)) continue;
    const src = fs.readFileSync(abs, 'utf8');
    if (nearLineContains(src, row.lineNumber, row.sinkNeedle)) {
      console.error(`[tt-active-sinks] active local TT row still appears present: ${row.localPath}:${row.lineNumber || '?'} (${row.sinkNeedle}) from ${row.key}`);
      failures += 1;
    }
  }
  console.log(`[tt-active-sinks] manifest active-local rows: ${rows.length}; unresolved: ${failures}`);
  return failures;
}

// The site CSP authorizes scripts by hash and per-response nonce, never 'unsafe-hashes', so any
// inline on* handler is dead on arrival. S422's live crawl found 34 public pages (FAQ toggles,
// journal filters, member lookup, membership IGNIS form) broken this way while this gate only
// walked vault-member/. It now walks every served file. Use data-vs-* + /assets/inline-actions.js.
// studio-hub/ is the internal operator console with its own build and is out of scope here.
const NOT_SERVED = new Set([
  'node_modules', 'docs', 'tests', 'scripts', 'context', 'logs', 'memory', 'prompts', 'handoffs', 'secrets',
  'supabase', 'cloudflare', 'output', 'playwright-report', 'test-results', 'lighthouse-results', 'audits',
  'portfolio', 'infra', 'studio-hub', 'dist', 'coverage',
]);

function runPublicInlineHandlerChecks() {
  const handlerPattern = /\son(?:click|change|input|submit|error|load|mouseenter|mouseleave|mouseover|mouseout)\s*=\s*["']/i;
  let failures = 0;
  const walk = (directory, top = false) => {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      if (entry.name.startsWith('.')) continue;
      if (top && entry.isDirectory() && NOT_SERVED.has(entry.name)) continue;
      const absolute = path.join(directory, entry.name);
      if (entry.isDirectory()) walk(absolute);
      else if (/\.(?:html|js)$/i.test(entry.name) && !/\.min\.js$/i.test(entry.name)) {
        const relative = path.relative(ROOT, absolute).replaceAll('\\', '/');
        const lines = fs.readFileSync(absolute, 'utf8').split(/\r?\n/);
        lines.forEach((line, index) => {
          if (!handlerPattern.test(line)) return;
          console.error(`[tt-active-sinks] CSP-blocked inline handler in ${relative}:${index + 1}`);
          failures += 1;
        });
      }
    }
  };
  walk(ROOT, true);
  console.log(`[tt-active-sinks] public inline-handler violations: ${failures}`);
  return failures;
}

const failures = runLegacyChecks() + runManifestChecks() + runPublicInlineHandlerChecks();
if (failures) process.exit(1);
console.log('[tt-active-sinks] active Trusted Types sink burn-down guards passed');
