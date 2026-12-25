#!/usr/bin/env node
// @verification-scope release — read-only probe of what a workflow credential can read.
/**
 * probe-release-readback-credentials.mjs
 *
 * An application release reads the production Worker and the Pages project from inside the
 * Pages workflow, with that workflow's own Cloudflare credential. Until 2026-12-25 no hosted
 * run had reached those reads, so nobody knew whether that credential may read the Worker.
 * This probe runs the release's own read functions with the credential in CLOUDFLARE_API_TOKEN
 * and prints one line per read: the HTTP status of every request the read made, and the
 * library's short reason code if the read stopped. A credential can read a resource when every
 * request for it was answered 200; a reason code after that is about the content, not the credential.
 *
 * It changes nothing, prints no response body and no credential, and exits 1 when a read
 * named as required got no answer or any answer other than 200.
 *
 *   node scripts/probe-release-readback-credentials.mjs <label> <required: worker,pages>
 */
import { readProductionWorker, readProductionPages } from './lib/production-postflight.mjs';

const [label, requiredText = ''] = process.argv.slice(2);
if (!/^[a-z][a-z-]{2,40}$/.test(label || '') || !/^(worker|pages)?(,(worker|pages))?$/.test(requiredText)) {
  console.error('usage: probe-release-readback-credentials.mjs <label> <worker,pages>');
  process.exit(2);
}
const required = new Set(requiredText.split(',').filter(Boolean));
// Only the library's own short code leaves this process; anything else in a message is dropped.
const reason = error => (String(error?.message ?? error).match(/[a-z][a-z0-9]*(?:[-:][a-z0-9]+)+/i)?.[0] ?? 'unreadable-reason').slice(0, 80);
const reads = { worker: fetchImpl => readProductionWorker({}, { fetchImpl }), pages: fetchImpl => readProductionPages(null, { fetchImpl }) };

let refusedRequired = 0;
for (const [name, read] of Object.entries(reads)) {
  const statuses = [];
  const recording = async (url, options) => {
    try { const response = await fetch(url, options); statuses.push(response.status); return response; }
    catch (error) { statuses.push(0); throw error; }
  };
  let stopped = null;
  try { await read(recording); } catch (error) { stopped = reason(error); }
  const answered = statuses.length > 0 && statuses.every(status => status === 200);
  const needed = required.has(name);
  if (needed && !answered) refusedRequired += 1;
  console.log(`${label} reads ${name}: ${answered ? 'credential accepted' : 'credential NOT accepted'} · http ${statuses.join(',') || 'none'}${stopped ? ` · read stopped at ${stopped}` : ' · read complete'}${needed && !answered ? ' · REQUIRED' : ''}`);
}
process.exit(refusedRequired ? 1 : 0);
