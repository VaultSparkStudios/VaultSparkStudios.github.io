#!/usr/bin/env node
/**
 * Run the approved-image screenshot tests in a local Linux container, as the hosted check does.
 *
 * Windows renders text differently, so a local Windows run cannot tell whether the hosted check will pass.
 * The member page loads two libraries from a CDN, so the container keeps its network; only the local
 * preview is tested. Approved images are never written: the repository is mounted read-only except for the results folder.
 *
 *   node scripts/check-linux-screenshots.mjs [-g <title filter>] [--repeat <n>]
 *   node scripts/check-linux-screenshots.mjs --self-test
 *
 * @check-mode dry-run: an operator command. The build check runs its self-test only, because it needs
 * Docker and several minutes.
 *
 * Needs Docker, the image below, and the DejaVu fonts of the hosted runner in VS_LINUX_FONTS
 * (default: .cache/linux-fonts). Exit 0 = all passed, 1 = a test failed, 2 = the check could not run.
 */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { spawn } from './lib/safe-spawn.mjs';

export const IMAGE = 'mcr.microsoft.com/playwright:v1.62.1-noble';
const ROOT = process.cwd();
const RESULTS = '.cache/linux-screenshots';

export function parseArgs(argv) {
  const out = { filter: '', repeat: 1 };
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '-g' && argv[i + 1]) out.filter = argv[(i += 1)];
    else if (argv[i] === '--repeat' && /^[1-9]$/.test(argv[i + 1] || '')) out.repeat = Number(argv[(i += 1)]);
    else throw new Error(`unknown or incomplete option: ${argv[i]}`);
  }
  return out;
}

/** The image can ship an older browser build than the installed test library asks for. */
export function containerScript(revision) {
  return [
    'set -u', 'cd /work',
    `want=/ms-playwright/chromium_headless_shell-${revision}`,
    'have=$(ls -d /ms-playwright/chromium_headless_shell-* | head -1)',
    '[ -e "$want" ] || ln -s "$have" "$want"',
    'fc-cache -f >/dev/null 2>&1',
    'LOCAL_PREVIEW_FIXTURES=1 LOCAL_PREVIEW_PORT=4173 node scripts/local-preview-server.mjs >/tmp/preview.log 2>&1 & preview=$!',
    'until curl -sf http://127.0.0.1:4173/ >/dev/null; do kill -0 $preview 2>/dev/null || { cat /tmp/preview.log; exit 2; }; sleep 0.2; done',
    `BASE_URL=http://127.0.0.1:4173 exec node node_modules/@playwright/test/cli.js test visual-regression --project=chromium --workers=3 --retries=0 --update-snapshots=none --reporter=list --output=/work/${RESULTS}/output "$@"`,
  ].join('\n');
}

export function dockerArgs({ root, fonts, revision, filter, repeat }) {
  const tests = [`--repeat-each=${repeat}`, ...(filter ? ['-g', filter] : [])];
  return ['run', '--rm', '--cpus', '4',
    '-v', `${root}:/work:ro`, '-v', `${path.join(root, RESULTS)}:/work/${RESULTS}`,
    '-v', `${fonts}:/usr/share/fonts/truetype/dejavu:ro`,
    IMAGE, 'bash', '-c', containerScript(revision), 'screenshots', ...tests];
}

const run = (args, inherit) => new Promise((resolve) => {
  const child = spawn('docker', args, { windowsHide: true, stdio: inherit ? ['ignore', 'inherit', 'inherit'] : 'ignore' });
  child.on('error', () => resolve(2));
  child.on('close', (code) => resolve(code ?? 2));
});

function selfTest() {
  const need = (ok, name) => { if (!ok) throw new Error(`self-test failed: ${name}`); };
  const throws = (argv) => { try { parseArgs(argv); return false; } catch { return true; } };
  const plain = dockerArgs({ root: '/repo', fonts: '/fonts', revision: '9', ...parseArgs([]) });
  const some = dockerArgs({ root: '/repo', fonts: '/fonts', revision: '9', ...parseArgs(['-g', 'home; rm x', '--repeat', '3']) });
  need(plain.includes('/repo:/work:ro'), 'repository is read-only');
  need(plain.join(' ').includes('--update-snapshots=none'), 'approved images are never updated');
  need(/BASE_URL=http:\/\/127\.0\.0\.1:4173 exec/.test(plain.join(' ')), 'only the local preview is tested, never production');
  need(plain.includes('--repeat-each=1') && !plain.includes('-g'), 'defaults');
  need(some.includes('home; rm x') && !some[some.indexOf('-c') + 1].includes('rm x'), 'the filter stays a separate argument');
  need(some.includes('--repeat-each=3'), 'repeat');
  need(throws(['--update']) && throws(['-g']) && throws(['--repeat', '0']), 'bad options are refused');
  console.log('check-linux-screenshots self-test: 7/7 passed');
}

async function main() {
  if (process.argv.includes('--self-test')) return selfTest();
  const options = parseArgs(process.argv.slice(2));
  const fonts = path.resolve(process.env.VS_LINUX_FONTS || '.cache/linux-fonts');
  const stop = (message) => { console.error(`check-linux-screenshots: cannot run · ${message}`); process.exitCode = 2; };
  if (!fs.existsSync(fonts) || !fs.readdirSync(fonts).some((name) => name.endsWith('.ttf'))) return stop(`no fonts in ${path.relative(ROOT, fonts) || fonts}; set VS_LINUX_FONTS`);
  if (await run(['image', 'inspect', IMAGE]) !== 0) return stop(`Docker is not running or ${IMAGE} is not installed`);
  const { browsers } = JSON.parse(fs.readFileSync('node_modules/playwright-core/browsers.json', 'utf8'));
  const revision = browsers.find((b) => b.name === 'chromium-headless-shell').revision;
  fs.mkdirSync(RESULTS, { recursive: true });
  process.exitCode = await run(dockerArgs({ root: ROOT, fonts, revision, ...options }), true);
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) await main();
