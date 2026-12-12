import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { readPathList, writePathList } from '../scripts/lib/path-list.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const workflow = (name) => fs.readFileSync(path.join(ROOT, '.github/workflows', name), 'utf8');

test('a release list past the 128 KB Linux limit survives the trip through a file', (t) => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'path-list-'));
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  const paths = Array.from({ length: 3072 }, (_, i) => `news/2026-12-12/a-story-with-a-typical-long-headline-slug-number-${i}/index.html`);
  const file = writePathList('resolved', paths, directory);
  assert.ok(fs.statSync(file).size > 131072);
  assert.deepEqual(readPathList(['--paths-file', file], {}), paths);
  assert.deepEqual(readPathList([], { LANE_PATHS_FILE: file }), paths);
  assert.deepEqual(readPathList(['--paths', 'a.html b.html'], { LANE_PATHS_FILE: file }), ['a.html', 'b.html']);
  assert.throws(() => readPathList(['--paths-file', ''], {}), /needs a file/);
  assert.throws(() => readPathList(['--paths-file', path.join(directory, 'gone.txt')], {}), /ENOENT/);
  assert.equal(writePathList('resolved', [], directory), '');
  assert.throws(() => writePathList('../escape', paths, directory), /not safe/);
});

test('no workflow step receives the release list itself', () => {
  for (const name of ['pages-deploy.yml', 'desk-content-release.yml']) {
    const text = workflow(name);
    // The founder-typed hotfix list is a handful of paths and stays inline.
    const inline = text.split('\n').filter((line) => /^\s+[A-Z_]+: .*outputs\.paths\b/.test(line) && !/HOTFIX_RESOLVED/.test(line));
    assert.deepEqual(inline, [], name);
    assert.doesNotMatch(text, /--paths "\$LANE_PATHS"/);
  }
  assert.match(workflow('pages-deploy.yml'), /LANE_PATHS_FILE: \$\{\{ steps\.content-refs\.outputs\.paths_file \}\}/);
});
