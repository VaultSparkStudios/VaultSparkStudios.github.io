// help-inert.mjs — S473 [audit #3]. `--help` never does the work.
//
// A script with no help handling treats `--help` as nothing and runs: `start-sync.mjs --help`
// pulled and rebased, `check-release-proof.mjs --help` ran the check, and an agent that asks a
// script what it does is the usual way that happens. Import this FIRST in a script that has no
// help handling of its own:
//
//   import './lib/help-inert.mjs';
//
// Imports are evaluated in order, so this runs before the script's other imports and before any
// of its own code. When the command line has `--help` or `-h`, it prints the script's opening
// comment and exits 0. Otherwise it does nothing. Arguments after a bare `--` are not read.
//
// Do not use it in a script whose exit 0 is an answer someone acts on while its arguments are
// text from elsewhere (a verdict on a command, a free-text lookup). Such a script answers help
// itself, in the one argument position where help can be meant.
//
// It acts only when the guard is the first line of code in the file node was started with. A
// script with its own help text can import a guarded script and keep its own `--help`.
//
// This file is shared with other projects. It imports only node's own modules and must stay
// that way, so a project that receives a guarded script can always load it.
import fs from 'node:fs';
import path from 'node:path';

// The two flags people and agents type to ask what a script does. lib/argv-guard.mjs also reads
// -? and /? as help for the scripts that call it. They are left out here on purpose: a guarded
// script has no argument parser, and either could be a search pattern or a path it was given.
// This file imports nothing from the repo, so the list is its own; a test keeps it inside
// HELP_ALIASES.
export const HELP_FLAGS = Object.freeze(['--help', '-h']);
export const INERT_NOTICE = 'No action taken (--help is inert by design · D-S281.1).';
export const GUARD_IMPORT = /^[ \t]*import\s+['"](?:\.{1,2}\/)+(?:[\w.-]+\/)*help-inert\.mjs['"]\s*;?[ \t]*$/;
const MAX_LINES = 80;

/**
 * The index of the first line of code: after the shebang, blank lines, // lines and comment
 * blocks that start a line. Nothing before that line can be a string, so a /* inside a path
 * such as 'scripts/*.mjs' is never mistaken for a comment. Returns lines.length when there is none.
 */
export function firstCodeLineIndex(lines) {
  let inBlock = false;
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i].trim();
    if (inBlock) { if (line.includes('*/')) { inBlock = false; if (line.slice(line.indexOf('*/') + 2).trim()) return i; } continue; }
    if (!line || (i === 0 && line.startsWith('#!')) || line.startsWith('//')) continue;
    if (line.startsWith('/*')) {
      const end = line.indexOf('*/', 2);
      if (end < 0) { inBlock = true; continue; }
      if (!line.slice(end + 2).trim()) continue;
    }
    return i;
  }
  return lines.length;
}

/** Is the guard this script's first line of code? Only then does it run before everything else. */
export function importsHelpGuard(source) {
  const lines = String(source || '').replace(/^\uFEFF/, '').split(/\r?\n/);
  return GUARD_IMPORT.test(lines[firstCodeLineIndex(lines)] ?? '');
}

// Lines at the top of a file that are written for tools, not for a reader. `global x, y` is one
// only as a whole one-line block: a sentence may start with the word "global".
const TOOL_LINE = /^(?:eslint-|@ts-|prettier-ignore|tier[12]-test:|c8 ignore|istanbul ignore)/;
const TOOL_BLOCK = /^globals? /;

/**
 * The comments above a script's first line of code, as plain lines: what it is and how to run it.
 * Every comment block before the code counts, so a marker line on top does not hide the usage
 * under it. Lines written for tools are left out.
 */
export function headerText(source) {
  const lines = String(source || '').replace(/^\uFEFF/, '').split(/\r?\n/);
  const end = firstCodeLineIndex(lines);
  const out = [];
  let inBlock = false;
  for (let i = 0; i < end; i += 1) {
    const raw = lines[i];
    const line = raw.trim();
    if (inBlock) {
      if (line.includes('*/')) inBlock = false;
      out.push(raw.replace(/\s*\*+\/\s*$/, '').replace(/^\s*\*\s?/, ''));
    } else if (i === 0 && line.startsWith('#!')) {
      continue;
    } else if (!line) {
      out.push('');
    } else if (line.startsWith('//')) {
      out.push(raw.replace(/^\s*\/\/\s?/, ''));
    } else if (line.startsWith('/*')) {
      const text = raw.replace(/^\s*\/\*+\s?/, '').replace(/\s*\*+\/\s*$/, '');
      if (line.indexOf('*/', 2) < 0) inBlock = true;
      else if (TOOL_BLOCK.test(text.trim())) continue;
      out.push(text);
    }
  }
  const kept = out.filter((text) => !TOOL_LINE.test(text.trim())).filter((text, i, all) => text.trim() || (all[i - 1] ?? '').trim());
  while (kept.length && !kept[0].trim()) kept.shift();
  while (kept.length && !kept[kept.length - 1].trim()) kept.pop();
  if (kept.length > MAX_LINES) return [...kept.slice(0, MAX_LINES), `… (${kept.length - MAX_LINES} more lines in the file)`].join('\n');
  return kept.join('\n');
}

/**
 * The script's own arguments: everything before a bare `--`. What follows `--` belongs to a
 * command the script was asked to run (`capacity.mjs run -- du -h`), and a help word there is
 * that command's business.
 */
export function ownArguments(argv = process.argv) {
  const args = argv.slice(2);
  const stop = args.indexOf('--');
  return stop < 0 ? args : args.slice(0, stop);
}

/** What `--help` prints for a guarded script. Null when the guard must stay out of the way. */
export function helpOutput({ argv = process.argv, read = (file) => fs.readFileSync(file, 'utf8') } = {}) {
  const entry = argv[1];
  if (!entry || !ownArguments(argv).some((arg) => HELP_FLAGS.includes(arg))) return null;
  let source;
  try { source = read(entry); } catch { return null; }
  if (!importsHelpGuard(source)) return null;
  const header = headerText(source);
  const name = path.basename(String(entry));
  return `${header || `${name} has no description at the top of its file.`}\n\n${INERT_NOTICE}\n`;
}

const text = helpOutput();
if (text !== null) {
  // Written in one synchronous call: a queued write can be lost when the process exits.
  try { fs.writeSync(1, text); } catch { console.log(text); }
  process.exit(0);
}
