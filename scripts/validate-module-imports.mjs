#!/usr/bin/env node
// Validate that named imports inside studio-hub/src and scripts/ resolve to
// actual named exports in the target module. Closes the S109 feedbackView
// class of defect (imported `getRuntimeConfig`, target only exports
// `getHubRuntimeConfig`).
//
// Scope: studio-hub/src/**/*.js + scripts/**/*.mjs, relative-path imports only.
// Skips: bare specifiers, absolute URLs, default imports, namespace imports.

import { readFile, readdir, mkdtemp, writeFile, rm, lstat } from "node:fs/promises";
import assert from "node:assert/strict";
import { tmpdir } from "node:os";
import { resolve, dirname, relative, join, basename, isAbsolute } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(fileURLToPath(import.meta.url), "../..");
// Each entry: { dir: relative root, ext: required file extension }
// Replaces node:fs/promises `glob` (Node 22+) so this runs on the Node 20 CI runner.
const SCAN_DIRS = [
  { dir: "studio-hub/src", ext: ".js" },
  { dir: "scripts", ext: ".mjs" },
];

// Portfolio-level scripts whose deps live in studio-ops, not this repo.
// They're inert here (never invoked from this tree) â€” skipping avoids false
// positives while preserving the validator's strictness on live code.
const SKIP_FILES = new Set(["scripts/compile-automation-queue.mjs"]);

const NAMED_IMPORT = /^\s*import\s*\{([^}]+)\}\s*from\s*["']([^"']+)["']/gm;
// A generator's star may touch `function` or the name. Async may not have
// a line terminator before `function`; ordinary declaration exports stay strict.
const NAMED_EXPORT = /^\s*export\s+(?:(?:async[^\S\r\n\u2028\u2029]+)?function(?:\s*\*\s*|\s+)|(?:class|const|let|var)\s+)([A-Za-z_$][\w$]*)/gm;
const EXPORT_LIST = /^\s*export\s*\{([^}]+)\}/gm;
const EXPORT_STAR = /^\s*export\s*\*\s*from\s*["']([^"']+)["']/gm;

async function walkDir(absDir, ext, relRoot) {
  let entries;
  try {
    entries = await readdir(absDir, { withFileTypes: true });
  } catch {
    return [];
  }
  const out = [];
  for (const entry of entries) {
    if (entry.name === "node_modules" || entry.name.startsWith(".")) continue;
    const abs = join(absDir, entry.name);
    if (entry.isDirectory()) {
      out.push(...(await walkDir(abs, ext, relRoot)));
    } else if (entry.isFile() && entry.name.endsWith(ext)) {
      out.push(relative(relRoot, abs));
    }
  }
  return out;
}

async function listFiles() {
  const out = [];
  for (const { dir, ext } of SCAN_DIRS) {
    out.push(...(await walkDir(resolve(ROOT, dir), ext, ROOT)));
  }
  return out;
}

function parseImportNames(block) {
  // For `import { x as y }` the target module must export `x` (pre-rename).
  return block
    .split(",")
    .map((s) => s.trim().split(/\s+as\s+/)[0].trim())
    .filter(Boolean);
}

function parseExportNames(block) {
  // For `export { x as y }` the externally-visible name is `y` (post-rename).
  return block
    .split(",")
    .map((s) => {
      const parts = s.trim().split(/\s+as\s+/);
      return (parts[1] || parts[0] || "").trim();
    })
    .filter(Boolean);
}

async function collectExports(absPath, seen = new Set()) {
  if (seen.has(absPath)) return new Set();
  seen.add(absPath);
  let src;
  try {
    src = await readFile(absPath, "utf8");
  } catch {
    return null; // missing file â€” report to caller
  }
  const names = new Set();
  for (const m of src.matchAll(NAMED_EXPORT)) names.add(m[1]);
  for (const m of src.matchAll(EXPORT_LIST)) for (const n of parseExportNames(m[1])) names.add(n);
  for (const m of src.matchAll(EXPORT_STAR)) {
    const starPath = resolvePath(absPath, m[1]);
    if (starPath) {
      const child = await collectExports(starPath, seen);
      if (child) for (const n of child) names.add(n);
    }
  }
  return names;
}

function resolvePath(fromAbs, spec) {
  if (!spec.startsWith(".")) return null;
  const base = resolve(dirname(fromAbs), spec);
  if (/\.(m?js)$/.test(base)) return base;
  return fromAbs.endsWith(".mjs") ? `${base}.mjs` : `${base}.js`;
}

async function validate() {
  const files = await listFiles();
  const issues = [];
  for (const rel of files) {
    if (SKIP_FILES.has(rel.replace(/\\/g, "/"))) continue;
    const abs = resolve(ROOT, rel);
    const src = await readFile(abs, "utf8");
    for (const m of src.matchAll(NAMED_IMPORT)) {
      const names = parseImportNames(m[1]);
      const spec = m[2];
      if (!spec.startsWith(".")) continue;
      const targetAbs = resolvePath(abs, spec);
      if (!targetAbs) continue;
      const exports = await collectExports(targetAbs);
      if (exports === null) {
        issues.push({ file: rel, spec, problem: "target file not found", names });
        continue;
      }
      for (const n of names) {
        if (!exports.has(n)) {
          issues.push({ file: rel, spec, problem: `missing named export \`${n}\``, names: [n] });
        }
      }
    }
  }
  return { files: files.length, issues };
}

async function selfTest() {
  const directory = await mkdtemp(join(tmpdir(), "website-module-imports-"));
  try {
    const target = join(directory, "exports.mjs");
    await writeFile(target, [
      "export function* catFileBatch() {}",
      "export function * spaced() {}",
      "export function*compact() {}",
      "export function\n *\n multiline() {}",
      "export async function* asyncGenerator() {}",
      "export async\tfunction * asyncSpaced() {}",
      "export async\u00a0function*unicodeWhitespace() {}",
      "export function ordinary() {}",
      "export async function ordinaryAsync() {}",
      "export class Example {}",
      "export const constant = 1;",
      "export let mutable = 1;",
      "export var legacy = 1;",
      "const internal = 1;",
      "export { internal as alias };",
    ].join("\n"));
    const names = await collectExports(target);
    assert.deepEqual([...names].sort(), ["catFileBatch", "spaced", "compact", "multiline", "asyncGenerator", "asyncSpaced", "unicodeWhitespace", "ordinary", "ordinaryAsync", "Example", "constant", "mutable", "legacy", "alias"].sort());
    for (const missing of ["unknown", "internal", "default", "function", "async"]) {
      assert.equal(names.has(missing), false, `must reject missing named export ${missing}`);
    }
    await writeFile(join(directory, "reexport.mjs"), 'export * from "./exports.mjs";\n');
    assert.deepEqual(await collectExports(join(directory, "reexport.mjs")), names);
    assert.equal(await collectExports(join(directory, "missing.mjs")), null);
    for (const invalid of ["export function* () {}", "export const* invented = 1;", "export async\nfunction* broken() {}", "export functionNotADeclaration() {}"]) {
      assert.equal([...invalid.matchAll(NAMED_EXPORT)].length, 0, `not a named declaration: ${invalid}`);
    }
    assert.deepEqual(parseImportNames("catFileBatch as local, unknown"), ["catFileBatch", "unknown"]);
    console.log("validate-module-imports: self-test passed (generators, ordinary exports, reexports, missing/invalid rejection)");
  } finally {
    const temporaryRoot = resolve(tmpdir());
    const target = resolve(directory);
    const within = relative(temporaryRoot, target);
    assert.ok(within && !isAbsolute(within) && within !== ".." && !within.startsWith("../") && !within.startsWith("..\\"), "cleanup target must remain strictly inside the temporary directory");
    assert.ok(basename(target).startsWith("website-module-imports-"), "cleanup target must have the owned temporary prefix");
    const state = await lstat(target);
    assert.ok(state.isDirectory() && !state.isSymbolicLink(), "cleanup target must be the owned directory, not a link");
    await rm(target, { recursive: true, force: true });
  }
}

if (process.argv.includes("--self-test")) {
  await selfTest();
  process.exit(0);
}

const { files, issues } = await validate();
if (issues.length === 0) {
  console.log(`validate-module-imports: clean (${files} files scanned)`);
  process.exit(0);
}
console.error(`validate-module-imports: ${issues.length} issue(s) across ${files} files:`);
for (const i of issues) {
  console.error(`  âœ— ${i.file} â†’ import from "${i.spec}" â€” ${i.problem}`);
}
process.exit(1);
