// proof-source-manifest.mjs — deterministic byte identity for the source set
// that a Studio Ops full-suite receipt certifies.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

// S473 [audit #2] — schema 2 hashes text the way Git stores it. Schema 1 hashed the bytes in
// the folder, where 110 of 2,698 sources had Windows line endings while Git held one form, so
// a Git step that rewrote a file changed its hash without changing its content (S469: one
// more full run). This file is shared with other projects and must not import a module that
// only Studio Ops has.
export const PROOF_SOURCE_SCHEMA = 2;
const SOURCE_EXT = /\.(?:mjs|cjs|js|ts|json|ya?ml)$/;

function normalize(rel) {
  return String(rel || '').replace(/\\/g, '/');
}

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const absolute = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(absolute, out);
    else if (SOURCE_EXT.test(entry.name)) out.push(absolute);
  }
  return out;
}

export function proofSourceInventory(root) {
  const candidates = [
    ...walk(path.join(root, 'scripts')),
    ...walk(path.join(root, 'ignis', 'src')),
    ...walk(path.join(root, '.github', 'workflows')),
    ...['package.json', 'ignis/src/package.json']
      .map((rel) => path.join(root, rel))
      .filter(fs.existsSync),
  ].map((absolute) => ({ absolute, path: normalize(path.relative(root, absolute)) }));
  return [...new Map(candidates.map((row) => [row.path, row])).values()]
    .sort((a, b) => a.path.localeCompare(b.path));
}

function hashBytes(bytes) {
  return crypto.createHash('sha256').update(bytes).digest('hex');
}

/**
 * CR LF becomes LF, as Git stores text. A file with a NUL byte, or with any CR that is not
 * followed by LF, is left whole: Git reads both as binary and stores them byte for byte.
 */
function storedFormBytes(bytes) {
  if (bytes.includes(0) || !bytes.includes(13)) return bytes;
  for (let i = 0; i < bytes.length; i += 1) if (bytes[i] === 13 && bytes[i + 1] !== 10) return bytes;
  const out = Buffer.allocUnsafe(bytes.length);
  let n = 0;
  for (let i = 0; i < bytes.length; i += 1) {
    if (bytes[i] === 13 && bytes[i + 1] === 10) continue;
    out[n] = bytes[i];
    n += 1;
  }
  return out.subarray(0, n);
}

function schemaOf(value) {
  return value === 1 ? 1 : PROOF_SOURCE_SCHEMA;
}

function manifestRoot(files) {
  const canonical = files.map((row) => `${row.path}\\0${row.sha256}\\n`).join('');
  return hashBytes(Buffer.from(canonical, 'utf8'));
}

export function buildProofSourceManifestFromEntries(entries = [], { schemaVersion = PROOF_SOURCE_SCHEMA } = {}) {
  const files = [...new Map(entries.map((row) => [normalize(row.path), {
    path: normalize(row.path),
    sha256: row.sha256,
  }])).values()].sort((a, b) => a.path.localeCompare(b.path));
  return {
    schemaVersion: schemaOf(schemaVersion),
    algorithm: 'sha256',
    totalFiles: files.length,
    rootHash: manifestRoot(files),
    files,
  };
}

export function buildProofSourceManifestForPaths(root, relativePaths = [], { schemaVersion = PROOF_SOURCE_SCHEMA } = {}) {
  const schema = schemaOf(schemaVersion);
  const files =[...new Set(relativePaths.map(normalize))]
    .sort((a, b) => a.localeCompare(b))
    .map((rel) => {
      const absolute = path.resolve(root, rel);
      const rootPrefix = path.resolve(root) + path.sep;
      if (absolute !== path.resolve(root) && !absolute.startsWith(rootPrefix)) {
        throw new Error(`proof source escapes root: ${rel}`);
      }
      if (!fs.existsSync(absolute) || !fs.statSync(absolute).isFile()) {
        throw new Error(`proof source missing: ${rel}`);
      }
      const bytes = fs.readFileSync(absolute);
      return { path: rel, sha256: hashBytes(schema === 1 ? bytes : storedFormBytes(bytes)) };
    });
  return buildProofSourceManifestFromEntries(files, { schemaVersion: schema });
}

export function buildProofSourceManifest(root, { schemaVersion = PROOF_SOURCE_SCHEMA } = {}) {
  return buildProofSourceManifestForPaths(root, proofSourceInventory(root).map((row) => row.path), { schemaVersion });
}

/**
 * The live sources hashed the way `stored` was, so an older result is compared like with like.
 * Comparing a schema 1 list with a schema 2 list would report every file that has Windows line
 * endings in the folder as changed. `live` is reused when it already has the stored schema.
 */
export function liveSourcesLike(root, stored, live = null) {
  const schema = schemaOf(stored?.schemaVersion);
  if (live && live.schemaVersion === schema) return live;
  return buildProofSourceManifest(root, { schemaVersion: schema });
}

export function validateProofSourceManifest(manifest) {
  const errors = [];
  if (![1, PROOF_SOURCE_SCHEMA].includes(manifest?.schemaVersion) || manifest?.algorithm !== 'sha256') errors.push('unsupported proof-source manifest schema or algorithm');
  if (!Array.isArray(manifest?.files)) errors.push('proof-source manifest files missing');
  const files = Array.isArray(manifest?.files) ? manifest.files : [];
  const paths = new Set();
  for (const row of files) {
    if (!row?.path || paths.has(row.path)) errors.push(`missing or duplicate proof-source path: ${row?.path || '(missing)'}`);
    if (!/^[a-f0-9]{64}$/.test(row?.sha256 || '')) errors.push(`invalid proof-source sha256: ${row?.path || '(missing)'}`);
    paths.add(row?.path);
  }
  if (manifest?.totalFiles !== files.length) errors.push(`proof-source totalFiles ${manifest?.totalFiles} != ${files.length}`);
  if (files.length && manifestRoot(files) !== manifest?.rootHash) errors.push('proof-source rootHash does not authenticate stored entries');
  return { ok: errors.length === 0, errors };
}

export function diffProofSourceManifests(expected, actual, { limit = 8 } = {}) {
  const before = new Map((expected?.files || []).map((row) => [normalize(row.path), row.sha256]));
  const after = new Map((actual?.files || []).map((row) => [normalize(row.path), row.sha256]));
  const added = [];
  const removed = [];
  const changed = [];
  for (const [file, digest] of after) {
    if (!before.has(file)) added.push(file);
    else if (before.get(file) !== digest) changed.push(file);
  }
  for (const file of before.keys()) if (!after.has(file)) removed.push(file);
  const bounded = (rows) => rows.sort().slice(0, limit);
  return {
    added: bounded(added),
    removed: bounded(removed),
    changed: bounded(changed),
    counts: { added: added.length, removed: removed.length, changed: changed.length },
    truncated: added.length > limit || removed.length > limit || changed.length > limit,
  };
}

export function formatProofSourceDiff(diff) {
  const parts = [];
  for (const key of ['added', 'removed', 'changed']) {
    const count = diff?.counts?.[key] || 0;
    if (count) parts.push(`${key} ${count}: ${(diff[key] || []).join(', ')}${diff.truncated ? ' …' : ''}`);
  }
  return parts.join(' · ') || 'manifest root differs without a file-level delta';
}

export default { PROOF_SOURCE_SCHEMA, liveSourcesLike, proofSourceInventory, buildProofSourceManifest, buildProofSourceManifestForPaths, buildProofSourceManifestFromEntries, validateProofSourceManifest, diffProofSourceManifests, formatProofSourceDiff };
