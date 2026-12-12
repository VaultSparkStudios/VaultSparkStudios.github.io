/**
 * path-list.mjs — S423. Release path lists travel between workflow steps in a file.
 *
 * Linux refuses any single argument or environment value over 128 KB. The Desk's
 * release list was 72 KB at 865 paths and grows every day, so passing the list
 * itself would have stopped every release at roughly 1,580 paths.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

/** Write the list for later steps of the same job; returns the file to put in `paths_file`. */
export function writePathList(name, paths, directory = process.env.RUNNER_TEMP || os.tmpdir()) {
  if (!/^[a-z-]+$/.test(name)) throw new Error('path list name is not safe');
  if (!paths.length) return ''; // an empty output lets a step fall back to another lane's list
  const file = path.join(directory, `release-paths-${name}.txt`);
  fs.writeFileSync(file, `${paths.join('\n')}\n`);
  return file;
}

/** Read `--paths-file <file>` or LANE_PATHS_FILE, then fall back to `--paths` or LANE_PATHS. */
export function readPathList(argv = process.argv, env = process.env) {
  const value = (name) => { const at = argv.indexOf(name); return at < 0 ? null : argv[at + 1] || ''; };
  const named = value('--paths-file'), inline = value('--paths');
  if (named === '') throw new Error('--paths-file needs a file');
  const file = named ?? (inline === null ? env.LANE_PATHS_FILE : '');
  return (file ? fs.readFileSync(file, 'utf8') : inline || env.LANE_PATHS || '').split(/\s+/).filter(Boolean);
}
