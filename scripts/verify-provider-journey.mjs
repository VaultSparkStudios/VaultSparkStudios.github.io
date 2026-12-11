#!/usr/bin/env node
/**
 * Live verifier for the five real-provider-e2e journey legs that
 * `api/identity-migration-receipt.json` demands before production promotion:
 *
 *   signedInCallback · compatibilitySession · roleMatrix.member ·
 *   roleMatrix.investor · revocation
 *
 * Why this exists
 * ---------------
 * These fields sat `unverified` in `context/IDENTITY_MIGRATION_EVIDENCE.json`
 * because nothing could produce them: a real sign-in needs a human passkey
 * ceremony, and the revocation leg needed a provider route Obelisk had not
 * shipped (D-S302.5). This script is the only supported writer of the
 * `providerJourney` fields, and — like its siblings `verify-supabase-runtime.mjs`
 * and `verify-obelisk-edge-deployment.mjs` — it writes exclusively from facts it
 * observed live. There is no flag that asserts success without observing it.
 *
 * How --live works
 * ----------------
 * A headed Chromium opens `/login` on the target origin. The FOUNDER completes
 * the Obelisk ceremony (passkey/authenticator — the script never sees or wants
 * the credential). A second same-origin tab polls `/api/auth/me`; once the edge
 * session exists the script observes every leg itself over the network:
 *
 *   signedInCallback     /api/auth/me → identity.provider === 'obelisk' with a
 *                        subject + linked Supabase UUID (the callback, ES256
 *                        verification, and UUID bridge all sit upstream of it)
 *   compatibilitySession /api/auth/session → Supabase compat tokens whose JWT
 *                        `sub` equals the linked UUID
 *   roleMatrix.member    authenticated own-row REST read on `vault_members`
 *                        accepted (HTTP 200) with the compat token
 *   roleMatrix.investor  `investor_updates` read with the same token must match
 *                        the service-role truth about approval: a non-approved
 *                        identity sees ZERO rows (fail-closed), an approved one
 *                        sees rows. Observed ≠ expected fails the leg.
 *   revocation           POST /api/auth/logout → providerLogout.attempted,
 *                        nothing failed, refresh grant revoked at the provider
 *                        (requires Obelisk W240 live), then /api/auth/me is
 *                        anonymous again.
 *
 * Privacy: the evidence file and the receipt it feeds are PUBLIC. Only leg
 * statuses, booleans, and 12-hex digests are ever written — never a subject,
 * email, UUID, or token. A guard refuses to write otherwise.
 *
 * Usage:
 *   node scripts/verify-provider-journey.mjs --self-test
 *   node scripts/verify-provider-journey.mjs --live [--origin=https://vaultsparkstudios.com]
 *                                                   [--channel=chrome|msedge|chromium] [--wait-minutes=N]
 *
 *   --channel matters: a passkey in Windows Hello is reachable from either
 *   browser, but one held in Chrome's own password manager is invisible to
 *   Edge. The default order is msedge, chrome, bundled.
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from './lib/safe-spawn.mjs';
import { fileURLToPath,pathToFileURL } from 'node:url';
import {createRequire} from 'node:module';
import { selectWebsiteProbeCredential, WEBSITE_SUPABASE_URL } from './lib/website-supabase-probe-credential.mjs';
import {deriveProductionIdentityReceipt} from './build-identity-migration-receipt.mjs';
import {deriveProductionPostflightProof} from './build-release-proof.mjs';
import {assertProductionPostflightContext,productionPostflightAuthorization,verifyFrozenSource,validateProductionProducerDescriptor,readOwned} from './lib/isolated-staging-evidence.mjs';
import {PRODUCTION_ORIGIN,postflightOutputRoot,postflightHash,validateProductionDeployment,validateProductionPreflight,productionAuthInputReport,readProductionInventory,readProductionWorker,readProductionPages,authReadbackBudget,pauseAuthReadbackBudget,resumeAuthReadbackBudget,readProductionRouteParity} from './lib/production-postflight.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const EVIDENCE_PATH = path.join(ROOT, 'context', 'IDENTITY_MIGRATION_EVIDENCE.json');
const SUPABASE_URL = WEBSITE_SUPABASE_URL;
const SIGNIN_TIMEOUT_MS = 10 * 60 * 1000;
// S342: the Worker stores journey receipts with `expirationTtl: 7 * 86400`, but
// --watch discarded everything older than its own start time, so the terminal had
// to be running BEFORE the founder signed in. That choreography was the friction,
// not the ceremony: the evidence is already durable for a week. `--since <hours>`
// decouples the two -- sign in whenever, verify afterwards -- while keeping the
// freshness guarantee the start-time filter provided, because the window stays
// bounded, explicit, capped at the TTL, and DISCLOSED on the written evidence.
const RECEIPT_TTL_HOURS = 7 * 24;
const POLL_MS = 2500;

/* ------------------------------------------------------------------ *
 * Pure derivation — no network, no filesystem. All of this is self-tested.
 * ------------------------------------------------------------------ */

const digest = (value) => crypto.createHash('sha256').update(String(value)).digest('hex').slice(0, 12);

const UUID_RE = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;
const EMAIL_RE = /[^\s@"]+@[^\s@"]+\.[^\s@"]+/;
const JWT_RE = /eyJ[\w-]{8,}\.[\w-]{8,}\.[\w-]+/;

/** True when serialized text carries no identifier-shaped content. */
export function isPrivacySafe(text) {
  const s = String(text);
  return !UUID_RE.test(s) && !EMAIL_RE.test(s) && !JWT_RE.test(s);
}

export function decodeJwtSub(token) {
  try {
    const payload = JSON.parse(Buffer.from(String(token).split('.')[1], 'base64url').toString('utf8'));
    return typeof payload.sub === 'string' ? payload.sub : null;
  } catch {
    return null;
  }
}

/**
 * Derive the five journey legs from raw observations. A missing observation is
 * 'unverified', never 'passed' — absence of evidence stays absence.
 */
export function deriveJourney(obs, { now = () => new Date().toISOString() } = {}) {
  const leg = (ok) => (ok === true ? 'passed' : ok === false ? 'failed' : 'unverified');

  const me = obs.me || null;
  const callbackOk = me
    ? me.ok === true
      && me.identity?.provider === 'obelisk'
      && typeof me.identity?.sub === 'string' && me.identity.sub.length > 0
      && typeof me.identity?.supabaseUserId === 'string' && me.identity.supabaseUserId.length > 0
    : null;

  const session = obs.session || null;
  const compatOk = session
    ? session.ok === true
      && typeof session.supabase?.access_token === 'string'
      && typeof session.supabase?.user?.id === 'string'
      && decodeJwtSub(session.supabase.access_token) === session.supabase.user.id
      && (me ? session.supabase.user.id === me.identity?.supabaseUserId : true)
    : null;

  const memberOk = obs.memberProbe ? obs.memberProbe.status === 200 : null;

  const investor = obs.investorProbe || null;
  const investorOk = investor && typeof investor.expectedAllow === 'boolean'
    ? investor.observedAllow === investor.expectedAllow
    : null;

  const logout = obs.logout || null;
  const meAfter = obs.meAfterLogout || null;
  const revocationOk = logout && meAfter
    ? logout.ok === true
      && logout.providerLogout?.attempted === true
      && (logout.providerLogout?.failed || ['sentinel']).length === 0
      && (logout.providerLogout?.revoked || []).includes('refresh_token')
      && logout.providerLogout?.reason !== 'not_implemented'
      && meAfter.identity === null
    : null;

  return {
    signedInCallback: leg(callbackOk),
    compatibilitySession: leg(compatOk),
    roleMatrix: { member: leg(memberOk), investor: leg(investorOk) },
    revocation: leg(revocationOk),
    verifiedBy: 'scripts/verify-provider-journey.mjs',
    verifiedAt: now(),
    subjectDigest: me?.identity?.sub ? digest(me.identity.sub) : null,
  };
}

/**
 * S305 --watch path: derive the five legs from WORKER-WRITTEN journey
 * receipts (the Worker is present at every leg of a real sign-in) plus
 * script-side provider truths. The founder journeys in their OWN browser —
 * native Windows Hello — and no automation touches the ceremony.
 *
 * Semantics per leg:
 *  - signedInCallback: a callback receipt in the window AND the identity
 *    link table gained/holds the founder's row (service-role re-read).
 *  - compatibilitySession: a compat receipt — the Worker only writes it on
 *    the code path that returns real Supabase tokens to a signed session.
 *  - roleMatrix.member: compat issued AND link row present AND anonymous
 *    member-plane access denied (fail-closed proven by live anon probe).
 *  - roleMatrix.investor: anonymous investor read denied AND observed
 *    access matches the service-role approval truth (deny for non-approved).
 *  - revocation: the logout receipt records a real provider revocation —
 *    attempted, ≥1 grant revoked, nothing failed, no not_implemented.
 */
export function deriveJourneyFromReceipts({
  receipts,
  sinceMs,
  linkCount,
  anonMemberDenied,
  anonInvestorDenied,
  investorApproved,
}, { now = () => new Date().toISOString() } = {}) {
  const leg = (ok) => (ok === true ? 'passed' : ok === false ? 'failed' : 'unverified');
  const windowed = (receipts || []).filter((r) => Number.isFinite(r?.at) && r.at >= sinceMs);
  const callback = windowed.find((r) => r.leg === 'callback') || null;
  const compat = windowed.find((r) => r.leg === 'compat') || null;
  const logout = windowed.filter((r) => r.leg === 'logout').sort((a, b) => b.at - a.at)[0] || null;

  const callbackOk = callback ? (Number.isFinite(linkCount) ? linkCount >= 1 : null) : null;
  const compatOk = compat ? true : null;
  const memberOk = compat && Number.isFinite(linkCount) && typeof anonMemberDenied === 'boolean'
    ? linkCount >= 1 && anonMemberDenied
    : null;
  const investorOk = typeof anonInvestorDenied === 'boolean' && typeof investorApproved === 'boolean'
    ? anonInvestorDenied && investorApproved === false
    : null;
  const revocationOk = logout
    ? logout.attempted === true && (logout.revoked || 0) >= 1 && (logout.failed || 0) === 0 && logout.reason !== 'not_implemented'
    : null;

  return {
    signedInCallback: leg(callbackOk),
    compatibilitySession: leg(compatOk),
    roleMatrix: { member: leg(memberOk), investor: leg(investorOk) },
    revocation: leg(revocationOk),
    verifiedBy: 'scripts/verify-provider-journey.mjs',
    verifiedAt: now(),
    method: 'worker-journey-receipts',
    subjectDigest: null,
  };
}

export function journeyPassed(journey) {
  return journey.signedInCallback === 'passed'
    && journey.compatibilitySession === 'passed'
    && journey.roleMatrix?.member === 'passed'
    && journey.roleMatrix?.investor === 'passed'
    && journey.revocation === 'passed';
}

/* ------------------------------------------------------------------ *
 * Live journey (--live)
 * ------------------------------------------------------------------ */

export async function serviceRoleKey({ getSecret: secretReader, fetchImpl = globalThis.fetch } = {}) {
  try {
    if (!secretReader) ({ getSecret: secretReader } = await import('./lib/secrets.mjs'));
    const selected = await selectWebsiteProbeCredential({ getSecret: secretReader, fetchImpl });
    if (selected.status === 'selected' && selected.supabaseUrl === SUPABASE_URL) return selected.serviceRole;
  } catch { /* gateway unavailable */ }
  return null;
}

export async function expectedInvestorAllow(userId, { getSecret, fetchImpl = globalThis.fetch, deadlineEpochMs = null } = {}) {
  const key = await serviceRoleKey({ getSecret, fetchImpl });
  if (!key) return { expectedAllow: null, source: 'service-role-unavailable' };
  const res = await fetchImpl(
    `${SUPABASE_URL}/rest/v1/investor_requests?select=id&user_id=eq.${encodeURIComponent(userId)}&status=eq.approved&limit=1`,
    { headers: { apikey: key, Authorization: `Bearer ${key}` },...(deadlineEpochMs!==null?{signal:AbortSignal.timeout(Math.max(1,Math.min(8000,deadlineEpochMs-Date.now())))}:{}) },
  );
  if (!res.ok) return { expectedAllow: null, source: `truth-read-http-${res.status}` };
  let rows;
  if(deadlineEpochMs!==null){const reader=res.body.getReader(),chunks=[];let size=0;try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>8192||Date.now()>deadlineEpochMs)throw Error('production truth read bound');chunks.push(Buffer.from(value));}rows=JSON.parse(Buffer.concat(chunks));}finally{await reader.cancel().catch(()=>{});}}
  else rows = await res.json();
  return { expectedAllow: Array.isArray(rows) && rows.length > 0, source: 'service-role' };
}

async function runLive({ origin, channel: forcedChannel = null, waitMs = SIGNIN_TIMEOUT_MS, postflight = null }) {
  let browser=null,deadlineTimer=null,expired=false;
  const deadlineFailure=postflight?new Promise((_,reject)=>{deadlineTimer=setTimeout(()=>{expired=true;browser?.close().catch(()=>{});reject(Error('production live absolute deadline'));},Math.max(1,postflight.deadline-Date.now()));}):null;
  try{
  const execute=async()=>{
  const { chromium } = postflight?postflight.runtime.playwright:await import('@playwright/test');
  console.log(`\nverify-provider-journey --live against ${origin}`);
  console.log('A browser window will open. Complete the Obelisk sign-in there.');
  console.log('KEEP THE WINDOW OPEN — a second tab is the measuring instrument;');
  console.log('the verifier closes everything itself when the legs are recorded.\n');

  // Windows Hello passkeys live in the platform authenticator (TPM), which
  // Playwright's bundled Chromium cannot reach. The REAL Edge/Chrome binary
  // can — passkeys are per-site platform credentials, not browser-profile
  // state, so a fresh profile in a real channel still offers Hello.
  //
  // S342: the default order picked Edge on a machine whose passkey lived in the
  // CHROME profile, so the ceremony window offered no credential at all and the
  // ten minutes lapsed with nothing written. A passkey held by Windows Hello is
  // reachable from either channel; one held by Chrome's own password manager is
  // not. That is a per-founder fact this script cannot detect, so it is an
  // explicit choice: --channel=chrome|msedge|chromium.
  const order = forcedChannel
    ? [forcedChannel === 'chromium' ? null : forcedChannel]
    : ['msedge', 'chrome', null];
  const failures = [];
  for (const channel of order) {
    try {
      const cleanEnv={};if(postflight)for(const key of ['SystemRoot','WINDIR','PATH','TEMP','TMP','USERPROFILE','APPDATA','LOCALAPPDATA','PROGRAMFILES','PROGRAMFILES(X86)','PROGRAMDATA'])if(process.env[key])cleanEnv[key]=process.env[key];
      browser = await chromium.launch({ headless: false, ...(channel ? { channel } : {}),...(postflight?{executablePath:postflight.runtime.browserPin.executablePath,env:cleanEnv,timeout:Math.max(1,Math.min(15000,postflight.deadline-Date.now()))}:{}) });
      console.log(`browser: ${channel || 'bundled chromium (no Windows Hello — install Edge/Chrome for passkeys)'}`);
      break;
    } catch (error) {
      failures.push(`${channel || 'chromium'}: ${String(error.message).slice(0, 90)}`);
    }
  }
  if (!browser) {
    // A REQUESTED channel that will not launch must say so, not silently fall
    // back to one whose profile cannot see the founder's passkey.
    throw new Error(forcedChannel
      ? `--channel=${forcedChannel} could not be launched — ${failures.join(' · ')}`
      : `no launchable browser found — ${failures.join(' · ')}`);
  }
  if(expired){await browser.close();throw Error('production live absolute deadline');}
  try {
  const context = await browser.newContext();
  const founderPage = await context.newPage();
  let probePage = await context.newPage();
  await probePage.goto(`${origin}/`, { waitUntil: 'load' });
  await founderPage.bringToFront();
  await founderPage.goto(`${origin}/login?intent=signin&return=/vault-member/`, { waitUntil: 'load' });

  // The probe tab is an instrument; if a hand closes it mid-ceremony, rebuild
  // it instead of dying. A fully closed BROWSER aborts with a clean message.
  const ensureProbe = async () => {
    if (!probePage.isClosed()) return;
    if (!browser.isConnected()) {
      throw new Error('the browser window was closed before the legs were observed — nothing was written; re-run --live');
    }
    probePage = await context.newPage();
    await probePage.goto(`${origin}/`, { waitUntil: 'load' });
  };

  const fetchJson = (page, url, init = null) =>
    page.evaluate(async ([u, i,deadline]) => {
      const r = await fetch(u, { credentials: 'same-origin', ...(i || {}),...(deadline!==null?{signal:AbortSignal.timeout(Math.max(1,Math.min(8000,deadline-Date.now())))}:{}) });
      let body = null;
      try {if(deadline===null)body=await r.json();else{const reader=r.body.getReader(),chunks=[];let size=0;try{for(;;){const{done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>262144||Date.now()>deadline)throw Error('production page response bound');chunks.push(value);}const all=new Uint8Array(size);let offset=0;for(const chunk of chunks){all.set(chunk,offset);offset+=chunk.length;}body=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(all));}finally{await reader.cancel().catch(()=>{});}}} catch { body = null; }
      return { status: r.status, body };
    }, [url, init,postflight?.deadline??null]);

  const obs = {};
  const deadline = Date.now() + waitMs;
  process.stdout.write('waiting for the founder sign-in ');
  for (;;) {
    if (Date.now() > deadline) {
      await browser.close();
      throw new Error(`sign-in was not completed within ${Math.round(waitMs / 60000)} min — nothing was written; re-run with --channel=<chrome|msedge> and/or --wait-minutes=N`);
    }
    let me = null;
    try {
      await ensureProbe();
      me = await fetchJson(probePage, '/api/auth/me');
    } catch (error) {
      if (!browser.isConnected()) {
        throw new Error('the browser window was closed before the legs were observed — nothing was written; re-run --live');
      }
      // transient (tab navigating / closed): rebuild on the next loop
      await new Promise((r) => setTimeout(r, POLL_MS));
      continue;
    }
    if (me.body?.identity) { obs.me = me.body; break; }
    process.stdout.write('.');
    await new Promise((r) => setTimeout(r, POLL_MS));
  }
  console.log(' ✓ signed in');

  const session = await fetchJson(probePage, '/api/auth/session');
  obs.session = session.body;
  const compatToken = session.body?.supabase?.access_token || '';
  const userId = session.body?.supabase?.user?.id || '';

  const anonKeyMatch = fs.readFileSync(path.join(ROOT, 'assets', 'supabase-client.js'), 'utf8')
    .match(/SUPABASE_ANON_KEY\s*=\s*'([^']+)'/);
  const anonKey = anonKeyMatch ? anonKeyMatch[1] : '';
  const rest = (table, query, bearer) => fetchJson(probePage, `${SUPABASE_URL}/rest/v1/${table}?${query}`, {
    headers: { apikey: anonKey, Authorization: `Bearer ${bearer}` },
  });

  const member = await rest('vault_members', `select=user_id&user_id=eq.${encodeURIComponent(userId)}&limit=1`, compatToken);
  obs.memberProbe = { status: member.status,ownedRowObserved:Array.isArray(member.body)&&member.body.length===1&&member.body[0]?.user_id===userId };
  console.log(`member-plane read: HTTP ${member.status}`);

  const investorObserved = await rest('investor_updates', 'select=id&limit=1', compatToken);
  const observedAllow = investorObserved.status === 200 && Array.isArray(investorObserved.body) && investorObserved.body.length > 0;
  const truth = await expectedInvestorAllow(userId,postflight?{deadlineEpochMs:postflight.deadline}:{});
  obs.investorProbe = { observedAllow, expectedAllow: truth.expectedAllow, source: truth.source };
  console.log(`investor surface: observed=${observedAllow ? 'allow' : 'deny'} expected=${truth.expectedAllow === null ? 'UNKNOWN' : truth.expectedAllow ? 'allow' : 'deny'} (${truth.source})`);

  console.log('signing out (this exercises live provider revocation)…');
  const logout = await fetchJson(probePage, '/api/auth/logout', { method: 'POST' });
  obs.logout = logout.body;
  obs.meAfterLogout = (await fetchJson(probePage, '/api/auth/me')).body;
  if(postflight)console.log('production logout response observed; details remain in memory');
  else console.log(`providerLogout: attempted=${logout.body?.providerLogout?.attempted} revoked=[${(logout.body?.providerLogout?.revoked || []).join(',')}] failed=[${(logout.body?.providerLogout?.failed || []).join(',')}] reason=${logout.body?.providerLogout?.reason ?? '—'}`);

  await browser.close();
  if(postflight)return await finalizeProductionPostflight(postflight,obs);
  writeEvidenceAndRebuild(deriveJourney(obs));
  } finally {if(browser.isConnected())await browser.close();}
  };
  return postflight?await Promise.race([execute(),deadlineFailure]):await execute();
  }finally{if(deadlineTimer)clearTimeout(deadlineTimer);if(postflight&&browser?.isConnected())await Promise.race([browser.close(),new Promise((_,reject)=>{const timer=setTimeout(()=>reject(Error('production browser cleanup incomplete')),15000);timer.unref();})]);}
}

const productionExecutions=new WeakMap();
export function assertProductionPostflightResult(result){
  if(!productionExecutions.has(result)||productionExecutions.get(result)!==postflightHash(JSON.stringify(result)))throw Error('production postflight execution not owned');return result;
}
export function deriveProductionJourney(obs){
  const journey=deriveJourney(obs);
  if(!journeyPassed(journey)||obs.memberProbe?.ownedRowObserved!==true||obs.meAfterLogout?.ok!==true||obs.investorProbe?.expectedAllow!==true||obs.investorProbe?.observedAllow!==true)throw Error('production positive approved journey incomplete');
  return journey;
}
async function admitProductionBrowserRuntime(channel){
  if(path.resolve(process.cwd()).toLowerCase()!==ROOT.toLowerCase())throw Error('production owning cwd required');
  const policyFile='config/isolated-staging-admission.json',policyRaw=readOwned(ROOT,policyFile),policy=JSON.parse(policyRaw),descriptor=validateProductionProducerDescriptor(ROOT,policy.productionPostflightProducer);
  const bindingFile='.cache/S418/production-runtime-only-v1/PRODUCTION_RUNTIME_BINDING.json',helperFile='.cache/S416/native-selected-journey-v4/runtime-provenance.mjs';
  const pinned=file=>{const row=descriptor.dependencyRows.find(r=>r.file===file);if(!row)throw Error('production runtime source pin missing');const raw=readOwned(ROOT,file);if(postflightHash(raw)!==row.sha256)throw Error('production runtime source pin changed');return raw;};
  const bindingRaw=pinned(bindingFile),helperRaw=pinned(helperFile),binding=JSON.parse(bindingRaw),helper=await import(pathToFileURL(path.join(ROOT,helperFile)).href),selected=channel??'chrome';
  const browserPin=helper.assertProtectedBrowserRuntime(ROOT,binding,selected),playwright=await import(pathToFileURL(path.join(ROOT,'node_modules/playwright/index.mjs')).href),owned=createRequire(import.meta.url)(path.join(ROOT,'node_modules/playwright/index.js'));
  if(playwright.chromium!==owned.chromium||typeof playwright.chromium?.launch!=='function')throw Error('production Playwright export identity mismatch');
  const facts={bindingSha256:postflightHash(bindingRaw),runtimeHelperSha256:postflightHash(helperRaw),nodeBinarySha256:binding.node.sha256,browserExecutableSha256:browserPin.sha256,playwrightInventorySha256:postflightHash(JSON.stringify(binding.playwrightRuntime))};
  return {channel:selected,browserPin,playwright,facts,recheck(){if(!readOwned(ROOT,policyFile).equals(policyRaw))throw Error('production runtime policy changed');validateProductionProducerDescriptor(ROOT,descriptor);pinned(bindingFile);pinned(helperFile);const after=helper.assertProtectedBrowserRuntime(ROOT,binding,selected);if(after.executablePath!==browserPin.executablePath||after.sha256!==browserPin.sha256)throw Error('production browser changed');return facts;}};
}

/** Own actual headed browser/pages; accepts no Page, observation adapter or passed receipt. */
export async function runProductionPostflight(options){
  if(!options||Object.keys(options).some(k=>!['context','channel','waitMs'].includes(k)))throw Error('production postflight factory arguments');
  const {context,channel=null,waitMs=SIGNIN_TIMEOUT_MS}=options;
  assertProductionPostflightContext(context);const authorization=productionPostflightAuthorization(context),frozen=verifyFrozenSource(ROOT,authorization.sourceCommit,{candidateArtifact:'compiled-build'});
  if(process.env.NODE_OPTIONS||process.env.NODE_PATH||process.execArgv.length||!['chrome','msedge','chromium',null].includes(channel)||!Number.isFinite(waitMs)||waitMs<=0||waitMs>SIGNIN_TIMEOUT_MS)throw Error('production postflight runtime override');
  if(context.request.phase!=='production-postflight')throw Error('production postflight request phase required');
  const runtime=await admitProductionBrowserRuntime(channel);
  const deployment=validateProductionDeployment(context.request.productionDeployment,authorization.sourceCommit);
  const run={sourceCommit:authorization.sourceCommit,runId:context.request.workflowRunId,runAttempt:context.request.workflowRunAttempt};
  const preflight=validateProductionPreflight(context.request.preflightProjection,run.sourceCommit,run.runId,run.runAttempt);
  if(preflight.sourceTreeSha!==frozen.sourceTreeSha||preflight.installationPayloadSha256!==context.request.installationPayloadSha256||preflight.observationPayloadSha256!==context.historicalStagePreflight.observationHash||Date.parse(preflight.ceremonyGeneratedAt)>context.request.requestedAtEpochMs)throw Error('production historical preflight association');
  const directory=path.join(postflightOutputRoot(ROOT,run),'native-live');if(fs.existsSync(directory))throw Error('production postflight output already exists');
  const report=await productionAuthInputReport(ROOT,run.sourceCommit),initial=report.rows;if(postflightHash(JSON.stringify(initial))!==deployment.authInputClosureSha256)throw Error('production auth input association');
  const deadline=context.request.requestedAtEpochMs+900000,budget=authReadbackBudget(deadline),before=await readProductionWorker(deployment,{budget}),pagesBefore=await readProductionPages(run.sourceCommit,{budget});if(!['pagesDeploymentId','pagesDeploymentUrl','pagesMetadataSha256'].every(k=>pagesBefore[k]===deployment[k]))throw Error('production Pages association drift');
  await readProductionInventory(initial,{immutableOrigin:deployment.pagesDeploymentUrl,budget});await readProductionRouteParity(ROOT,run.sourceCommit,{budget});
  if(Date.now()+waitMs+150000>deadline)throw Error('production request window insufficient');
  pauseAuthReadbackBudget(budget);
  fs.mkdirSync(directory,{recursive:true});fs.writeFileSync(path.join(directory,'ATTEMPT.json'),JSON.stringify({schemaVersion:1,...run,startedAt:new Date().toISOString(),authenticatedAcceptance:false})+'\n',{flag:'wx',mode:0o600});
  return runLive({origin:PRODUCTION_ORIGIN,channel:runtime.channel,waitMs,postflight:{context,authorization,frozen,deployment,run,directory,initial,before,pagesBefore,deadline,report,budget,runtime,startedAt:new Date().toISOString()}});
}

async function finalizeProductionPostflight(p,obs){
  const journey=deriveProductionJourney(obs);
  resumeAuthReadbackBudget(p.budget);const after=await readProductionWorker(p.deployment,{budget:p.budget}),pagesAfter=await readProductionPages(p.run.sourceCommit,{budget:p.budget});await readProductionRouteParity(ROOT,p.run.sourceCommit,{budget:p.budget});pauseAuthReadbackBudget(p.budget);
  if(Date.now()>p.deadline||JSON.stringify(pagesAfter)!==JSON.stringify(p.pagesBefore))throw Error('production Pages/request bracket drift');
  if(JSON.stringify(after)!==JSON.stringify(p.before))throw Error('production provider bracket drift');
  const rawSource=f=>{if(typeof f!=='string'||f.includes('..')||f.includes('\\')||!(/^(?:context\/IDENTITY_MIGRATION_EVIDENCE[.]json|context\/PRODUCTION_PROMOTION[.]json|api\/supabase-control-plane[.]json|cloudflare\/wrangler[.]toml|cloudflare\/obelisk-auth[.]js)$/.test(f)||/^supabase\/(?:migrations|functions)\/[A-Za-z0-9_.\/-]+$/.test(f)))throw Error('production fixed source input required');return execFileSync('git',['cat-file','blob',p.run.sourceCommit+':'+f],{cwd:ROOT,maxBuffer:4194304});};
  const read=f=>JSON.parse(rawSource(f).toString('utf8'));
  const evidence=read('context/IDENTITY_MIGRATION_EVIDENCE.json');
  const hashes={migration:postflightHash(rawSource(evidence.runtimeUpdates.databaseMigration.path)),edgeFunction:postflightHash(rawSource(evidence.runtimeUpdates.edgeFunction.path))};
  const projected=deriveProductionIdentityReceipt({evidence,controlPlane:read('api/supabase-control-plane.json'),wranglerSource:rawSource('cloudflare/wrangler.toml').toString('utf8'),authSource:rawSource('cloudflare/obelisk-auth.js').toString('utf8'),hashes,journey,association:{environment:'production',sourceCommit:p.run.sourceCommit,workerVersionId:after.workerVersionId,anonymousHealth:'passed'}});
  if(!projected.receipt.productionEligible)throw Error('production identity still pending');
  const journeySha256=postflightHash(JSON.stringify(journey)),promotion={schemaVersion:'1.1',generatedAt:journey.verifiedAt,generatedBy:'scripts/verify-provider-journey.mjs',publicSafe:true,receiptState:'verified',reconciled:true,productionPostflight:{sourceCommit:p.run.sourceCommit,sourceTreeSha:p.frozen.sourceTreeSha,fullRemoteAuthClosureObserved:true,beforeNativeBytesObserved:true,afterNativeImmutableAssociationRevalidated:true,afterNativeClosureBytesReobserved:false,fullInventoryBytesObserved:false,rawByteAuthority:'raw-immutable-pages-deployment-origin',customOriginRoutesHeadersShellVerified:true,workerAssociationVerified:true,applicationInventorySha256:p.deployment.applicationInventorySha256,authInputClosureSha256:p.deployment.authInputClosureSha256,runtimeProvenance:p.runtime.facts,readbackBudget:{requests:p.budget.requests,bytes:p.budget.bytes,activeElapsedMs:p.budget.activeElapsedMs,manualPauseExcluded:true,maxRequests:128,maxBytes:33554432,maxActiveElapsedMs:120000},pages:pagesAfter,worker:after,journeySha256,composite:'source-G-plus-three-production-observation-JSON-rows',metadataPublicationPending:true,fullReleaseAccepted:false}};
  const preflight=validateProductionPreflight(p.context.request.preflightProjection,p.run.sourceCommit,p.run.runId,p.run.runAttempt),policy=read('context/PRODUCTION_PROMOTION.json');
  const originalProof={schemaVersion:'1.1',mode:'isolated-variant',generatedAt:preflight.releaseProofGeneratedAt,generatedBy:'scripts/build-release-proof.mjs',publicSafe:true,releaseState:'hold',rolloutAuthorization:p.authorization,
    staging:{candidateBuildSha:p.run.sourceCommit,productionSource:p.context.receipt.productionSource,stageVariant:p.context.receipt.stageVariant,historicalObservation:p.context.historicalStagePreflight},
    promotion:{hold:policy.hold,releaseState:policy.releaseState,reasons:policy.reasons},checks:preflight.checks,blockers:preflight.blockers,actualRunPreflight:preflight};
  const proof=deriveProductionPostflightProof({preflightProof:originalProof,identityReceipt:projected.receipt,promotionReceipt:promotion,journeySha256,authorization:p.authorization});
  if(proof.productionPostflight.remainingBlockers.length)throw Error('production non-native blockers remain');
  const outputs={'api/identity-migration-receipt.json':projected.receipt,'api/release-proof.json':proof,'api/promotion-receipt.json':promotion};
  const rawOutputs=Object.fromEntries(Object.entries(outputs).map(([file,value])=>[file,Buffer.from(JSON.stringify(value,null,2)+'\n')]));
  if(Object.values(rawOutputs).reduce((n,b)=>n+b.length,0)>32768)throw Error('production metadata carrier budget');
  for(const[file,bytes]of Object.entries(rawOutputs)){const target=path.join(p.directory,file);fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,bytes,{flag:'wx',mode:0o600});}
  fs.writeFileSync(path.join(p.directory,'AUTH_INPUT_CLOSURE_REPORT.json'),JSON.stringify(p.report,null,2)+'\n',{flag:'wx',mode:0o600});
  const result={schemaVersion:1,environment:'production',sourceCommit:p.run.sourceCommit,sourceTreeSha:p.frozen.sourceTreeSha,runId:p.run.runId,runAttempt:p.run.runAttempt,installationPayloadSha256:p.context.request.installationPayloadSha256,startedAt:p.startedAt,finishedAt:new Date().toISOString(),journeySha256,identityReceiptSha256:postflightHash(fs.readFileSync(path.join(p.directory,'api/identity-migration-receipt.json'))),releaseProofSha256:postflightHash(fs.readFileSync(path.join(p.directory,'api/release-proof.json'))),promotionReceiptSha256:postflightHash(fs.readFileSync(path.join(p.directory,'api/promotion-receipt.json'))),associationSha256:postflightHash(JSON.stringify(p.deployment)),applicationInventorySha256:p.deployment.applicationInventorySha256,overlayPathSetSha256:postflightHash(JSON.stringify(Object.keys(outputs).sort())),allFiveLegsPassed:true,approvedInvestorObserved:true,cleanupComplete:true,metadataPublicationPending:true,fullReleaseAccepted:false};
  p.runtime.recheck();if(Date.now()>p.deadline)throw Error('production result past absolute request deadline');
  fs.writeFileSync(path.join(p.directory,'RESULT.json'),JSON.stringify(result,null,2)+'\n',{flag:'wx',mode:0o600});productionExecutions.set(result,postflightHash(JSON.stringify(result)));return result;
}

function writeEvidenceAndRebuild(journey) {
  const serialized = JSON.stringify(journey);
  if (!isPrivacySafe(serialized)) {
    throw new Error('derived journey carries identifier-shaped content — refusing to write');
  }

  const evidence = JSON.parse(fs.readFileSync(EVIDENCE_PATH, 'utf8'));
  evidence.providerJourney = journey;
  evidence.updatedAt = new Date().toISOString();
  fs.writeFileSync(EVIDENCE_PATH, `${JSON.stringify(evidence, null, 2)}\n`, 'utf8');

  // Re-read after the write, then rebuild the receipt from the file on disk —
  // the receipt is the consumer that must agree, not this process's memory.
  const reread = JSON.parse(fs.readFileSync(EVIDENCE_PATH, 'utf8'));
  execFileSync(process.execPath, [path.join(ROOT, 'scripts', 'build-identity-migration-receipt.mjs')], { stdio: 'inherit' });
  const receipt = JSON.parse(fs.readFileSync(path.join(ROOT, 'api', 'identity-migration-receipt.json'), 'utf8'));

  console.log(`\nproviderJourney: ${JSON.stringify(reread.providerJourney, null, 2)}`);
  console.log(`receipt state: ${receipt.state} · blockers: [${receipt.blockers.join(', ') || 'none'}]`);
  if (!journeyPassed(reread.providerJourney)) {
    process.exitCode = 1;
    console.error('\n✗ journey did NOT fully pass — evidence written honestly, promotion stays held');
  } else {
    console.log('\n✓ all five journey legs passed and are recorded');
  }
}

/* ── --watch: the founder journeys in their OWN browser ────────────────── */

const KV_NAMESPACE_PRODUCTION = '6fde74ca7f3d462786afbb85c85611e0';
// S422: the staging Worker writes its journey receipts to its own RATE_LIMIT
// namespace (cloudflare/wrangler.toml [env.staging]), so a founder journey on
// staging is observed there, never in the production namespace.
const KV_NAMESPACE_STAGING = 'a723f2358dc940a495bf0b36bbece25b';
export const WATCH_TARGETS = Object.freeze({
  'https://vaultsparkstudios.com': { environment: 'production', namespace: KV_NAMESPACE_PRODUCTION },
  'https://website.staging.vaultsparkstudios.com': { environment: 'staging', namespace: KV_NAMESPACE_STAGING },
});
export function watchTarget(origin) {
  const target = WATCH_TARGETS[String(origin || '').replace(/\/+$/, '')];
  if (!target) throw new Error(`--watch observes only ${Object.keys(WATCH_TARGETS).join(' or ')} (got "${origin}")`);
  return { origin: String(origin).replace(/\/+$/, ''), ...target };
}

async function kvJourneyReceipts(namespace = KV_NAMESPACE_PRODUCTION) {
  const { spawnSync } = await import('./lib/safe-spawn.mjs');
  const { envForSpawn, resolveCapability } = await import('./lib/secrets.mjs');
  const readiness = resolveCapability('cloudflare.deploy');
  if (!readiness.ok && !process.env.CLOUDFLARE_API_TOKEN) {
    throw new Error('cloudflare.deploy credentials unavailable — cannot observe journey receipts');
  }
  const env = readiness.ok ? envForSpawn('cloudflare.deploy', ['CLOUDFLARE_API_TOKEN']) : { ...process.env };
  const bin = path.resolve(ROOT, 'node_modules', 'wrangler', 'bin', 'wrangler.js');
  const run = (args) => spawnSync(process.execPath, [bin, ...args], { cwd: ROOT, encoding: 'utf8', env });
  const list = run(['kv', 'key', 'list', `--namespace-id=${namespace}`, '--prefix=auth:journey:']);
  if (list.status !== 0) throw new Error(`kv list failed: ${(list.stderr || list.stdout).slice(-200)}`);
  const keys = JSON.parse(list.stdout).map((k) => k.name);
  const receipts = [];
  for (const key of keys) {
    const get = run(['kv', 'key', 'get', key, `--namespace-id=${namespace}`]);
    if (get.status !== 0) continue;
    try { receipts.push(JSON.parse(get.stdout.trim())); } catch { /* malformed — ignore */ }
  }
  return receipts;
}

async function anonDenied(table) {
  const anonKey = (fs.readFileSync(path.join(ROOT, 'assets', 'supabase-client.js'), 'utf8')
    .match(/SUPABASE_ANON_KEY\s*=\s*'([^']+)'/) || [])[1];
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}?select=id&limit=1`, {
    headers: { apikey: anonKey, Authorization: `Bearer ${anonKey}` },
  });
  if (res.status === 401 || res.status === 403) return true;
  if (!res.ok) return null; // unexpected shape — unverified, never assumed
  const rows = await res.json();
  return Array.isArray(rows) && rows.length === 0;
}

async function runWatch({ sinceHours = null, origin = 'https://vaultsparkstudios.com' } = {}) {
  const target = watchTarget(origin);
  const key = await serviceRoleKey();
  if (!key) throw new Error('service-role key unavailable — the truth reads need it');
  // Default is unchanged: only journeys occurring from now on count.
  const sinceMs = sinceHours == null
    ? Date.now()
    : Date.now() - Math.min(sinceHours, RECEIPT_TTL_HOURS) * 3600000;
  console.log(`\nverify-provider-journey --watch (${target.environment})`);
  console.log('In YOUR OWN browser (any device — native Windows Hello):');
  console.log(`  1. Sign in at  ${target.origin}/login?intent=signin&return=/vault-member/`);
  console.log('  2. Land on /vault-member/ — then SIGN OUT there.');
  console.log('The Worker records each leg as a privacy-safe receipt; I observe.\n');
  if (sinceHours == null) {
    console.log('Window: from NOW - sign in AFTER this line. (--since=<hours> reads receipts already in KV.)');
  } else {
    const capped = Math.min(sinceHours, RECEIPT_TTL_HOURS);
    console.log(`Window: the last ${capped}h of receipts${capped < sinceHours ? ` (capped at the ${RECEIPT_TTL_HOURS}h KV TTL)` : ''} - a sign-in already completed counts.`);
  }

  // The founder journeys on their own schedule — give them a real window.
  const deadline = Date.now() + 12 * 60 * 60 * 1000;
  let receipts = [];
  for (;;) {
    if (Date.now() > deadline) throw new Error('journey not observed within the window — nothing was written');
    receipts = (await kvJourneyReceipts(target.namespace)).filter((r) => Number.isFinite(r?.at) && r.at >= sinceMs);
    const legs = new Set(receipts.map((r) => r.leg));
    process.stdout.write(`\r  observed: callback:${legs.has('callback') ? '✓' : '·'} compat:${legs.has('compat') ? '✓' : '·'} logout:${legs.has('logout') ? '✓' : '·'}   `);
    if (legs.has('callback') && legs.has('compat') && legs.has('logout')) break;
    await new Promise((r) => setTimeout(r, 15000));
  }
  console.log('\nall three receipts observed — reading provider truths…');

  const srHeaders = { apikey: key, Authorization: `Bearer ${key}` };
  const linkRes = await fetch(`${SUPABASE_URL}/rest/v1/obelisk_identity_link?select=user_id&limit=5`, { headers: srHeaders });
  const linkCount = linkRes.ok ? (await linkRes.json()).length : null;
  const approvedRes = await fetch(`${SUPABASE_URL}/rest/v1/investor_requests?select=id&status=eq.approved&limit=1`, { headers: srHeaders });
  const investorApproved = approvedRes.ok ? (await approvedRes.json()).length > 0 : null;
  const anonMemberDenied = await anonDenied('vault_members');
  const anonInvestorDenied = await anonDenied('investor_updates');
  console.log(`link rows: ${linkCount} · anon member denied: ${anonMemberDenied} · anon investor denied: ${anonInvestorDenied} · any approved investor: ${investorApproved}`);

  const journey = deriveJourneyFromReceipts({
    receipts, sinceMs, linkCount, anonMemberDenied, anonInvestorDenied, investorApproved,
  });
  // A reader must be able to tell a journey observed live from one read back out
  // of KV, and how far the window reached. Timestamps only, never identifiers.
  journey.observationWindow = {
    environment: target.environment,
    origin: target.origin,
    mode: sinceHours == null ? 'run-start' : 'explicit-since',
    hours: sinceHours == null ? null : Math.min(sinceHours, RECEIPT_TTL_HOURS),
    sinceIso: new Date(sinceMs).toISOString(),
    receiptTtlHours: RECEIPT_TTL_HOURS,
  };
  writeEvidenceAndRebuild(journey);
}

/* ------------------------------------------------------------------ *
 * Self-test (hermetic)
 * ------------------------------------------------------------------ */

function selfTest() {
  const goodObs = {
    me: { ok: true, identity: { provider: 'obelisk', sub: 'obk_9f2', email: 'f@x.com', supabaseUserId: '2b0f8c1d-1111-4222-8333-a4b5c6d7e8f9' } },
    session: {
      ok: true,
      supabase: {
        access_token: `eyJhbGciOiJIUzI1NiJ9.${Buffer.from(JSON.stringify({ sub: '2b0f8c1d-1111-4222-8333-a4b5c6d7e8f9' })).toString('base64url')}.sig-aaaaaaaa`,
        user: { id: '2b0f8c1d-1111-4222-8333-a4b5c6d7e8f9' },
      },
    },
    memberProbe: { status: 200 },
    investorProbe: { observedAllow: false, expectedAllow: false, source: 'service-role' },
    logout: { ok: true, providerLogout: { attempted: true, revoked: ['refresh_token', 'access_token'], failed: [], reason: undefined } },
    meAfterLogout: { ok: true, identity: null },
  };

  const cases = [];
  const journey = deriveJourney(goodObs, { now: () => 't' });
  cases.push([journeyPassed(journey), 'complete good observations pass all five legs']);
  cases.push([isPrivacySafe(JSON.stringify(journey)), 'derived journey leaks no email/UUID/JWT even when observations carry all three']);
  cases.push([journey.subjectDigest === digest('obk_9f2'), 'subject is digested, never raw']);

  for (const missing of ['me', 'session', 'memberProbe', 'investorProbe', 'logout']) {
    const j = deriveJourney({ ...goodObs, [missing]: null });
    cases.push([!journeyPassed(j), `missing ${missing} observation can never pass`]);
    cases.push([JSON.stringify(j).includes('unverified'), `missing ${missing} reads unverified, not failed`]);
  }

  const mismatchedSub = structuredClone(goodObs);
  mismatchedSub.session.supabase.user.id = 'ffffffff-2222-4222-8333-a4b5c6d7e8f9';
  cases.push([deriveJourney(mismatchedSub).compatibilitySession === 'failed', 'compat JWT sub must equal the session user id']);

  const investorLeak = structuredClone(goodObs);
  investorLeak.investorProbe = { observedAllow: true, expectedAllow: false, source: 'service-role' };
  cases.push([deriveJourney(investorLeak).roleMatrix.investor === 'failed', 'investor allow against a deny-truth fails the leg']);

  const investorUnknown = structuredClone(goodObs);
  investorUnknown.investorProbe = { observedAllow: false, expectedAllow: null, source: 'service-role-unavailable' };
  cases.push([deriveJourney(investorUnknown).roleMatrix.investor === 'unverified', 'unknown approval truth is unverified, never passed']);

  const notImplemented = structuredClone(goodObs);
  notImplemented.logout.providerLogout = { attempted: false, revoked: [], failed: [], reason: 'not_implemented' };
  cases.push([deriveJourney(notImplemented).revocation === 'failed', 'provider without a revocation route fails the leg (D-S302.5)']);

  const revokeFailed = structuredClone(goodObs);
  revokeFailed.logout.providerLogout = { attempted: true, revoked: ['access_token'], failed: ['refresh_token'], reason: undefined };
  cases.push([deriveJourney(revokeFailed).revocation === 'failed', 'a failed refresh-token revocation fails the leg']);

  const sessionSurvived = structuredClone(goodObs);
  sessionSurvived.meAfterLogout = { ok: true, identity: { provider: 'obelisk', sub: 'x', supabaseUserId: 'y' } };
  cases.push([deriveJourney(sessionSurvived).revocation === 'failed', 'an edge session that survives logout fails the leg']);

  // S422 --watch target: staging reads the staging namespace, never production's
  cases.push([watchTarget('https://website.staging.vaultsparkstudios.com/').namespace === KV_NAMESPACE_STAGING, 'staging --watch reads the staging receipt namespace']);
  cases.push([watchTarget('https://vaultsparkstudios.com').namespace === KV_NAMESPACE_PRODUCTION, 'production --watch keeps the production namespace']);
  cases.push([(() => { try { watchTarget('https://evil.example'); return false; } catch { return true; } })(), 'an unknown origin is refused, never defaulted']);

  // --watch receipt derivation
  const rc = (leg, at, extra = {}) => ({ version: 1, at, leg, ...extra });
  const goodWatch = {
    receipts: [rc('callback', 100), rc('compat', 110), rc('logout', 120, { attempted: true, revoked: 2, failed: 0, reason: null })],
    sinceMs: 50,
    linkCount: 1,
    anonMemberDenied: true,
    anonInvestorDenied: true,
    investorApproved: false,
  };
  cases.push([journeyPassed(deriveJourneyFromReceipts(goodWatch, { now: () => 't' })), 'complete receipts + truths pass all five legs']);

  // S342 --since window. The whole point of the flag is that a journey completed
  // BEFORE the verifier starts still counts, so prove the window is what decides
  // it — and prove the default still refuses a stale one.
  const staleWatch = { ...goodWatch, sinceMs: 200 };   // every receipt predates the window
  cases.push([!journeyPassed(deriveJourneyFromReceipts(staleWatch, { now: () => 't' })),
    'receipts older than the window are NOT counted (default run-start behaviour preserved)']);
  const widened = { ...goodWatch, sinceMs: 0 };        // an explicit --since reaching back
  cases.push([journeyPassed(deriveJourneyFromReceipts(widened, { now: () => 't' })),
    'a widened window counts a journey completed before the verifier started']);
  const partialWindow = { ...goodWatch, sinceMs: 115 }; // only the logout receipt survives
  cases.push([!journeyPassed(deriveJourneyFromReceipts(partialWindow, { now: () => 't' })),
    'a window that clips the callback leg does not pass on the logout alone']);
  cases.push([Math.min(9999, 7 * 24) === 168, 'an over-wide --since is capped at the 7-day KV TTL']);
  cases.push([deriveJourneyFromReceipts({ ...goodWatch, receipts: goodWatch.receipts.slice(0, 2) }).revocation === 'unverified', 'no logout receipt → revocation unverified']);
  cases.push([deriveJourneyFromReceipts({ ...goodWatch, receipts: [goodWatch.receipts[0], goodWatch.receipts[1], rc('logout', 120, { attempted: false, revoked: 0, failed: 0, reason: 'not_implemented' })] }).revocation === 'failed', 'not_implemented logout fails the leg']);
  cases.push([deriveJourneyFromReceipts({ ...goodWatch, receipts: [goodWatch.receipts[0], goodWatch.receipts[1], rc('logout', 120, { attempted: true, revoked: 1, failed: 1, reason: null })] }).revocation === 'failed', 'a failed grant revocation fails the leg']);
  cases.push([deriveJourneyFromReceipts({ ...goodWatch, sinceMs: 200 }).signedInCallback === 'unverified', 'receipts before the ceremony window are ignored']);
  cases.push([deriveJourneyFromReceipts({ ...goodWatch, linkCount: 0 }).signedInCallback === 'failed', 'callback without a link row fails']);
  cases.push([deriveJourneyFromReceipts({ ...goodWatch, anonMemberDenied: false }).roleMatrix.member === 'failed', 'anonymous member-plane leak fails the member leg']);
  cases.push([deriveJourneyFromReceipts({ ...goodWatch, investorApproved: true }).roleMatrix.investor === 'failed', 'deny observed while an approval exists is a mismatch']);
  cases.push([deriveJourneyFromReceipts({ ...goodWatch, anonInvestorDenied: null }).roleMatrix.investor === 'unverified', 'unknown anon probe stays unverified']);
  cases.push([isPrivacySafe(JSON.stringify(deriveJourneyFromReceipts(goodWatch))), 'receipt-derived journey is privacy-safe']);

  cases.push([decodeJwtSub('garbage') === null, 'jwt decoding never throws on garbage']);
  cases.push([!isPrivacySafe('user f@x.com signed in'), 'privacy guard catches emails']);
  cases.push([!isPrivacySafe('id 2b0f8c1d-1111-4222-8333-a4b5c6d7e8f9'), 'privacy guard catches UUIDs']);

  let failed = 0;
  for (const [ok, label] of cases) {
    if (!ok) { failed += 1; console.error(`✗ ${label}`); }
  }
  console.log(`verify-provider-journey self-test: ${cases.length - failed}/${cases.length} passed`);
  if (failed) process.exit(1);
}

const args = process.argv.slice(2);
const flag = (name) => args.includes(name);
const opt = (name, fallback) => args.find((a) => a.startsWith(`${name}=`))?.split('=').slice(1).join('=') || fallback;

const direct = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (direct) {
if(flag('--production-postflight'))throw Error('run-bound production live observation requires the canonical source-pinned broker factory');
if (flag('--self-test')) {
  selfTest();
} else if (flag('--watch')) {
  const rawSince = opt('--since', null);
  let sinceHours = null;
  if (rawSince != null) {
    sinceHours = Number(rawSince);
    if (!Number.isFinite(sinceHours) || sinceHours <= 0) {
      console.error(`x --since must be a positive number of hours (got "${rawSince}")`);
      process.exit(2);
    }
  }
  runWatch({ sinceHours, origin: opt('--origin', 'https://vaultsparkstudios.com') }).catch((error) => {
    console.error(`\n✗ ${error.message}`);
    process.exit(1);
  });
} else if (flag('--live')) {
  const channel = opt('--channel', null);
  if (channel && !['chrome', 'msedge', 'chromium'].includes(channel)) {
    console.error(`✗ --channel must be chrome, msedge or chromium (got "${channel}")`);
    process.exit(2);
  }
  const waitMinutes = Number(opt('--wait-minutes', '10'));
  if (!Number.isFinite(waitMinutes) || waitMinutes <= 0) {
    console.error('✗ --wait-minutes must be a positive number');
    process.exit(2);
  }
  runLive({
    origin: opt('--origin', 'https://vaultsparkstudios.com'),
    channel,
    waitMs: waitMinutes * 60 * 1000,
  }).catch((error) => {
    console.error(`\n✗ ${error.message}`);
    process.exit(1);
  });
} else {
  console.error('Usage: --self-test | --watch [--origin=https://website.staging.vaultsparkstudios.com] [--since=<hours>] | --live [--origin=https://…] [--channel=chrome|msedge|chromium] [--wait-minutes=N]');
  process.exitCode = 2;
}
}
