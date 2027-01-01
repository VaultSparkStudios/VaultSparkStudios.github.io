// threat-model.mjs — S474 [audit #3]. A project's threat model as rules a program can read.
//
// docs/THREAT_MODEL.md says in words what a project protects and from whom. The rules beside it
// in docs/THREAT_MODEL.rules.json say what an agent working in the project may do, must ask
// about first, and must never do. Each never rule names the file and the exact text that
// enforces it, or says plainly that it is held by policy only. This module reads the rules and
// checks that every named enforcement is still there: a rule whose enforcement was deleted is
// worse than a rule that never had one, because people still trust it.
//
// What this module does NOT do: it approves nothing. The Founder-Twin decides what runs. A may
// rule shown beside a blocked item is a reason to try the agent path first (CANON-019), never
// permission, and a draft model says so each time it is cited.
//
// No spawns, no network. A function of the files under the given root.
import fs from 'node:fs';
import path from 'node:path';

export const RULES_REL = 'docs/THREAT_MODEL.rules.json';
export const DOC_REL = 'docs/THREAT_MODEL.md';
export const TABLE_START = '<!-- threat-model-rules:start (generated from docs/THREAT_MODEL.rules.json; edit the JSON, then run node scripts/check-threat-rules.mjs --write) -->';
export const TABLE_END = '<!-- threat-model-rules:end -->';
const CLASSES = ['may', 'ask', 'never'];
const CLASS_TITLE = { may: 'May do without asking', ask: 'Ask the Studio Owner first', never: 'Never' };
// A rules file may point only at ordinary project files: never above the root, and never into the
// credential folder or the cache, where a yes/no about a text would be an answer about a secret.
const CLOSED_FOLDERS = new Set(['secrets', '.cache', '.git']);
// A part of the path holding ":" (a Windows alternate stream, which reaches a closed folder under
// another name) or "~" (a Windows short name, such as SECRE~1) is refused, and so is any file whose
// name starts with .env.
export function insideProject(rel) {
  if (typeof rel !== 'string' || rel.trim() === '' || path.isAbsolute(rel) || /^[A-Za-z]:/.test(rel)) return false;
  const parts = rel.split(/[\\/]/).filter((s) => s && s !== '.');
  if (!parts.length || parts.includes('..')) return false;
  if (parts.some((s) => /[:~]/.test(s) || /^\.env/i.test(s))) return false;
  return !CLOSED_FOLDERS.has(parts[0].toLowerCase());
}
const inside = insideProject;
// Words that name an action another rule keeps for a person. An item that carries one gets no
// "may" note. ("Founder" and "owner" are not here: the blocker check exists for items that say
// a person must do something an agent can in fact do.)
const RESERVED_WORDS = ['force', 'production', 'billing', 'payment', 'delete', 'drop ', 'publish'];

const realDay = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`)) && new Date(`${s}T00:00:00Z`).toISOString().slice(0, 10) === s;

export function readThreatModel(root) {
  try {
    const model = JSON.parse(fs.readFileSync(path.join(root, RULES_REL), 'utf8'));
    return model && typeof model === 'object' && Array.isArray(model.rules) ? { present: true, model } : { present: true, model: null, error: 'no rules list' };
  } catch (e) {
    return e.code === 'ENOENT' ? { present: false, model: null } : { present: true, model: null, error: 'unreadable' };
  }
}

/** Structural problems, as sentences. Empty when the model is well formed. */
export function modelProblems(model) {
  const problems = [];
  if (!['draft', 'approved'].includes(model.status)) problems.push('status must be draft or approved');
  if (model.status === 'approved' && (typeof model.approvedBy !== 'string' || !model.approvedBy.trim() || !realDay(model.approvedAt))) problems.push('an approved model names who approved it and the date');
  if (model.status === 'draft' && (model.approvedBy || model.approvedAt)) problems.push('a draft cannot carry an approval');
  const seen = new Set();
  for (const [index, rule] of model.rules.entries()) {
    const name = typeof rule?.id === 'string' ? rule.id : `rule ${index + 1}`;
    if (!rule || typeof rule !== 'object') { problems.push(`${name}: not an object`); continue; }
    if (typeof rule.id !== 'string' || !/^[a-z0-9][a-z0-9-]{2,60}$/.test(rule.id)) problems.push(`${name}: id must be lowercase words joined by hyphens`);
    else if (seen.has(rule.id)) problems.push(`${name}: listed twice`);
    seen.add(rule.id);
    if (!CLASSES.includes(rule.class)) problems.push(`${name}: class must be may, ask or never`);
    else if (typeof rule.id === 'string' && !rule.id.startsWith(`${rule.class}-`)) problems.push(`${name}: the id starts with its class (${rule.class}-)`);
    for (const key of ['rule', 'why']) if (typeof rule[key] !== 'string' || rule[key].trim().length < 8) problems.push(`${name}: ${key} is missing`);
    const enforced = rule.enforcedBy;
    if (enforced !== undefined) {
      if (!Array.isArray(enforced) || !enforced.length) problems.push(`${name}: enforcedBy is a list with at least one entry`);
      else for (const e of enforced) {
        if (!inside(e?.file)) problems.push(`${name}: an enforcement file must be a path inside the repository`);
        if (typeof e?.text !== 'string' || e.text.trim().length < 6) problems.push(`${name}: an enforcement names at least six characters of exact text`);
      }
    }
    if (rule.class === 'never') {
      if (rule.policyOnly === true && enforced !== undefined) problems.push(`${name}: policyOnly and enforcedBy cannot both be set`);
      if (rule.notCovered !== undefined && (rule.policyOnly === true || typeof rule.notCovered !== 'string' || rule.notCovered.trim().length < 12)) problems.push(`${name}: notCovered says what the named code does not catch, on a rule that names code`);
      if (rule.policyOnly !== true && enforced === undefined) problems.push(`${name}: a never rule names its enforcement or says policyOnly`);
      if (rule.policyOnly === true && (typeof rule.policyReason !== 'string' || rule.policyReason.trim().length < 8)) problems.push(`${name}: a policy-only rule says why nothing enforces it`);
    } else if (rule.policyOnly !== undefined) problems.push(`${name}: policyOnly applies to never rules`);
    if (rule.covers !== undefined) {
      if (rule.class !== 'may') problems.push(`${name}: covers applies to may rules`);
      else if (!Array.isArray(rule.covers) || rule.covers.some((c) => typeof c !== 'string' || c.trim().length < 4)) problems.push(`${name}: covers is a list of phrases of four or more characters`);
    }
  }
  return problems;
}

/**
 * For every rule that names an enforcement: is the file there, and does it still hold the text?
 * A file that cannot be read is `unreadable`, never `enforced`.
 */
export function checkEnforcement(root, model, { read = (file) => fs.readFileSync(file, 'utf8') } = {}) {
  const rows = [];
  for (const rule of model.rules) {
    if (!rule || typeof rule !== 'object' || !Array.isArray(rule.enforcedBy)) continue;
    for (const e of rule.enforcedBy) {
      // S479: six spaces are six characters and stand in every file, so blank text proved any rule.
      if (!inside(e?.file) || typeof e?.text !== 'string' || e.text.trim().length < 6) { rows.push({ id: rule.id, file: String(e?.file), state: 'malformed' }); continue; }
      let body;
      try { body = read(path.join(root, e.file)); } catch (err) { rows.push({ id: rule.id, file: e.file, state: err.code === 'ENOENT' ? 'file-gone' : 'unreadable' }); continue; }
      rows.push({ id: rule.id, file: e.file, state: body.includes(e.text) ? 'enforced' : 'text-gone' });
    }
  }
  return rows;
}

/**
 * May rules whose phrases appear in the text. Plain phrases, compared without case: no pattern
 * from a data file is ever compiled. The answer is advice for the blocker check, not permission.
 */
export function matchingMayRules(model, text) {
  const haystack = String(text || '').toLowerCase();
  if (!model || !Array.isArray(model.rules) || !haystack) return [];
  // A phrase match cannot tell "deploy to staging" from "promote to production after staging".
  // An item that names something reserved gets no note at all: silence is safer than a wrong "may".
  if (RESERVED_WORDS.some((w) => haystack.includes(w))) return [];
  const approved = model.status === 'approved' && modelProblems(model).length === 0;
  return model.rules
    .filter((r) => r?.class === 'may' && Array.isArray(r.covers) && r.covers.some((c) => typeof c === 'string' && c.trim().length >= 4 && haystack.includes(c.trim().toLowerCase())))
    .map((r) => ({ id: r.id, rule: r.rule, modelStatus: approved ? 'approved' : 'draft' }));
}

/** The rules as a Markdown section, the same text for the same rules. */
export function renderRulesTable(model) {
  const cell = (s) => String(s ?? '').replace(/\|/g, '\\|').replace(/\s+/g, ' ').trim();
  const lines = [TABLE_START, ''];
  for (const cls of CLASSES) {
    const rules = model.rules.filter((r) => r?.class === cls);
    lines.push(`### ${CLASS_TITLE[cls]} (${rules.length})`, '');
    lines.push(cls === 'never' ? '| Rule | Why | Held by |' : '| Rule | Why |', cls === 'never' ? '|---|---|---|' : '|---|---|');
    for (const r of rules) {
      const held = r.policyOnly === true ? `Policy only: ${cell(r.policyReason)}` : `${(r.enforcedBy || []).map((e) => `\`${cell(e.file)}\``).join(', ')}${r.notCovered ? `. In part only: ${cell(r.notCovered)}` : ''}`;
      lines.push(cls === 'never' ? `| ${cell(r.rule)} | ${cell(r.why)} | ${held} |` : `| ${cell(r.rule)}${r.enforcedBy ? ` (checked by ${r.enforcedBy.map((e) => `\`${cell(e.file)}\``).join(', ')})` : ''} | ${cell(r.why)} |`);
    }
    lines.push('');
  }
  lines.push(TABLE_END);
  return lines.join('\n');
}

/** not-found when the markers are missing; current or stale otherwise. */
export function tableState(docText, model) {
  const start = docText.indexOf(TABLE_START);
  const end = docText.indexOf(TABLE_END);
  if (start === -1 || end === -1 || end < start) return { state: 'not-found' };
  const have = docText.slice(start, end + TABLE_END.length).replace(/\r\n/g, '\n');
  return { state: have === renderRulesTable(model) ? 'current' : 'stale', start, end: end + TABLE_END.length };
}

/**
 * state: missing · unreadable · invalid · broken · ok
 * `ok` means every named enforcement is still in place. It says nothing about approval: the
 * detail always carries the model's status.
 */
export function threatModelState(root, { read } = {}) {
  const got = readThreatModel(root);
  if (!got.present) return { state: 'missing', detail: `${RULES_REL} does not exist` };
  if (!got.model) return { state: 'unreadable', detail: `${RULES_REL} cannot be read (${got.error})` };
  const problems = modelProblems(got.model);
  if (problems.length) return { state: 'invalid', detail: `${problems.length} problem(s) in ${RULES_REL}: ${problems.slice(0, 4).join('; ')}${problems.length > 4 ? '; …' : ''}`, problems };
  const rows = checkEnforcement(root, got.model, read ? { read } : undefined);
  const broken = rows.filter((r) => r.state !== 'enforced');
  let doc = null;
  try { doc = tableState(fs.readFileSync(path.join(root, DOC_REL), 'utf8'), got.model).state; } catch { doc = 'no-document'; }
  const never = got.model.rules.filter((r) => r.class === 'never');
  const counts = `${got.model.rules.length} rules (${CLASSES.map((c) => `${got.model.rules.filter((r) => r.class === c).length} ${c}`).join(', ')}); of ${never.length} never rules, code holds ${never.filter((r) => r.policyOnly !== true && !r.notCovered).length} in full and ${never.filter((r) => r.policyOnly !== true && r.notCovered).length} in part (each gap is named), and ${never.filter((r) => r.policyOnly === true).length} are policy only`;
  const status = got.model.status === 'approved' ? `approved ${got.model.approvedAt}` : 'DRAFT, not yet approved by the Studio Owner';
  if (broken.length) return { state: 'broken', detail: `${broken.length} enforcement(s) no longer in place: ${broken.map((b) => `${b.id} → ${b.file} (${b.state})`).join('; ')}. ${counts}; ${status}`, broken, rows, model: got.model, doc };
  if (doc !== 'current') return { state: 'broken', detail: `${DOC_REL} ${doc === 'no-document' ? 'does not exist' : doc === 'not-found' ? 'has no generated rules section' : 'shows an older copy of the rules'}: run node scripts/check-threat-rules.mjs --write. ${counts}; ${status}`, broken: [], rows, model: got.model, doc };
  return { state: 'ok', detail: `${counts}; every named text is still in its file; ${status}`, broken: [], rows, model: got.model, doc };
}
