#!/usr/bin/env node
// check-threat-rules.mjs — S474 [audit #3]. Check that a project's threat model rules are well
// formed and that every enforcement they name is still in place.
//
// Usage: node scripts/check-threat-rules.mjs [--project <folder>] [--write] [--json]
//
//   (no flags)   read docs/THREAT_MODEL.rules.json in this project, verify each named file still
//                holds the named text, and check that docs/THREAT_MODEL.md shows the same rules
//   --project    check another folder (read-only there; --write is refused with --project)
//   --write      rewrite only the generated rules section of docs/THREAT_MODEL.md in this project
//
// Without --write nothing is changed. No action taken on --help.
// Exit 0 in place · 1 a rule or an enforcement is broken, or the document is behind · 2 arguments
// it cannot read · 3 the project has no rules file.
// This check approves nothing: what an agent may run is decided by the Founder-Twin.
// Sibling tool: scripts/check-security-baseline.mjs checks a project's security files; this one
// checks the agent rules and their enforcement.
import './lib/help-inert.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { DOC_REL, modelProblems, readThreatModel, renderRulesTable, RULES_REL, tableState, threatModelState } from './lib/threat-model.mjs';

const HERE = path.resolve(import.meta.dirname, '..');
const args = process.argv.slice(2);
let root = HERE, write = false, json = false, other = false;
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--json') json = true;
  else if (args[i] === '--write') write = true;
  else if (args[i] === '--project') {
    const value = args[++i];
    if (value === undefined || value.startsWith('--')) refuse('--project needs a folder');
    root = path.resolve(value); other = path.resolve(value) !== HERE;
  } else refuse(`unknown argument ${JSON.stringify(args[i])}`);
}
function refuse(message) { console.error(`check-threat-rules: ${message}`); process.exit(2); }
if (write && other) refuse('--write changes only this project; run it from the project that owns the document');

let wrote = false;
if (write) {
  const got = readThreatModel(root);
  if (!got.model) refuse(`cannot write: ${RULES_REL} ${got.present ? 'cannot be read' : 'does not exist'}`);
  const problems = modelProblems(got.model);
  if (problems.length) refuse(`cannot write: ${RULES_REL} has ${problems.length} problem(s), the first: ${problems[0]}`);
  const file = path.join(root, DOC_REL);
  let text;
  try { text = fs.readFileSync(file, 'utf8'); } catch { refuse(`cannot write: ${DOC_REL} does not exist`); }
  const at = tableState(text, got.model);
  if (at.state === 'not-found') refuse(`cannot write: ${DOC_REL} has no generated rules section markers`);
  if (at.state === 'stale') { fs.writeFileSync(file, text.slice(0, at.start) + renderRulesTable(got.model) + text.slice(at.end)); wrote = true; }
}

const state = threatModelState(root);
if (json) console.log(JSON.stringify({ project: root === HERE ? '.' : root, state: state.state, detail: state.detail, wrote, broken: state.broken ?? [], problems: state.problems ?? [], enforcement: state.rows ?? [] }, null, 2));
else {
  console.log(`Threat model — ${state.state}: ${state.detail}`);
  if (wrote) console.log(`  Rewrote the rules section of ${DOC_REL}.`);
  for (const p of state.problems ?? []) console.log(`  problem: ${p}`);
  for (const b of state.broken ?? []) console.log(`  broken: ${b.id} names ${b.file} (${b.state})`);
}
process.exit(state.state === 'ok' ? 0 : state.state === 'missing' ? 3 : 1);
