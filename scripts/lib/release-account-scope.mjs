// Decide whether a routine publication needs an attended production check.
// No permission to deploy, sign in, write account results or lift a release hold.
import { isDeepStrictEqual } from 'node:util';
import { SENSITIVE, PUBLIC_DATA_ARTIFACTS } from '../check-content-hotfix-gate.mjs';
import { isDeskContentPath } from './desk-content-paths.mjs';
import { releaseIdentityRequirements } from './release-candidate.mjs';
import { REPOSITORY, isHash, positiveInteger, requireFact as need, sha256 } from './isolated-staging-contract.mjs';

export const ATTENDED_TITLE = 'Cloudflare Pages Deploy (attended account check)';
export const PUBLIC_TITLE = 'Cloudflare Pages Deploy';
export const AUTOMATED_STEP = 'Verify unchanged production account integration';

export function activePagesRun(run, request) {
  return positiveInteger(request?.workflowRunId) && positiveInteger(request.workflowRunAttempt) &&
    isHash(request.sourceCommit, 40) && run?.id === request.workflowRunId &&
    run.run_attempt === request.workflowRunAttempt && run.head_sha === request.sourceCommit &&
    run.name === PUBLIC_TITLE && run.repository?.full_name === REPOSITORY &&
    run.head_repository?.full_name === REPOSITORY && run.path === '.github/workflows/pages-deploy.yml' &&
    /^release-s[1-9][0-9]*-website-[a-f0-9]{7}$/.test(run.head_branch) &&
    run.head_branch.endsWith(request.sourceCommit.slice(0, 7)) &&
    run.event === 'workflow_dispatch' && run.status === 'in_progress';
}

export function assertAttendance(run, request, readiness) {
  need(activePagesRun(run, request) && run.display_title === ATTENDED_TITLE &&
    ['existing-authorized-manual-passkey', 'existing-authorized-manual-totp'].includes(readiness),
    'production-attendance-not-selected');
}

// Only these existing public reports qualify. A new feed may be client
// configuration even if its filename contains none of the sensitive words.
const reports = new Set([
  'ai-discovery-health', 'analytics-summary', 'candidate-artifact-manifest',
  'canonical-destination-reachability', 'commit-map', 'deploy-currency', 'ecosystem-analytics',
  'ecosystem-stats', 'ecosystem-velocity', 'feedback-provenance', 'field-win', 'geo-vitals',
  'ignis-platform-status', 'intelligence-budget', 'intent-map', 'nervous-system',
  'news-critique-packets', 'news-desk-engagement', 'news-desk-feed', 'news-desk-freshness',
  'news-desk-reactions', 'news-desk-search', 'news-desk-stats', 'news-desk', 'news-visual-receipts',
  'newsroom-run', 'og-coverage', 'oracle-insights', 'proof-aware-projects', 'public-status',
  'release-dependencies', 'release-proof', 'staging-health', 'status-proof', 'studio-timeline',
  'tt-summary', 'uptime', 'ux-decision-ledger', 'worker-route-history', 'worker-route-provenance'
].map(name => 'api/' + name + '.json'));

// Both directions of the diff matter. The caller disables rename detection.
// A Desk pin is verification data, checked against the actual prior deployment
// separately. No other config file or workflow is eligible for this exception.
export function routinePath(file) {
  if (typeof file !== 'string' || !/^[a-zA-Z0-9_./-]+$/.test(file) ||
      file.split('/').some(p => !p || p === '.' || p === '..')) return false;
  if (file === 'config/desk-compiled-reports.json') return true;
  const p = file.toLowerCase();
  if (p === 'api/promotion-receipt.json' || SENSITIVE.some(s => p.startsWith(s.toLowerCase())) ||
      /^(functions|workers|migrations|scripts|server|api\/auth|\.well-known)\//.test(p)) return false;
  if (/^docs\/visual-proof\//.test(p)) return false;
  if (/^(docs|audits|logs|portfolio|memory)\/.+\.(?:md|json|ndjson)$/.test(file) ||
      /^tests\/[a-z0-9-]+\.unit\.spec\.mjs$/.test(file) ||
      /^context\/(?:archive\/)?[A-Za-z0-9_.-]+\.md$/.test(file) ||
      /^context\/(PROJECT_STATUS|COMPLIANCE_HISTORY|GENOME_HISTORY|STATE_VECTOR)\.json$/.test(file)) return true;
  if (/(?:^|[./_-])(?:auth|login|logout|signup|signin|identity|passkey|session|member|membership|investor|admin|entitlement|account|oauth|callback|permission|token|security|trust|policy|obelisk|supabase)(?:[./_-]|$)/.test(p)) return false;
  if (PUBLIC_DATA_ARTIFACTS.includes(file) || reports.has(file) ||
      /^api\/news-desk-search-[0-9]{4}-(?:0[1-9]|1[0-2])\.json$/.test(file)) return true;
  if (file === 'sitemap.xml' || /^assets\/(?:og|desk-personas)\/.+\.(?:png|webp|avif|jpe?g)$/.test(file)) return true;
  if (/^data\/news-desk\/(?:art|art-provenance|days)\/[a-z0-9-]+\.(?:png|json)$/.test(file) ||
      /^data\/(?:cloudflare-analytics|field-verdicts|ignis-search-index|inp-soak-verdicts|lqip-map|news-desk\/prediction-ledger)\.json$/.test(file) ||
      /^data\/(?:cloudflare-analytics|news-desk-engagement|news-desk-reactions|rum)-history\.ndjson$/.test(file) ||
      /^feed\/forge-ledger\.(json|xml)$/.test(file)) return true;
  return false;
}

// No HTML is routine by path. Accept two generated API publication dates
// only if every other byte is identical. News must already have been served
// and verified byte for byte on the prior production edition.
function apiDates(bytes) {
  const text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes);
  let count = 0;
  const stable = text.replace(/<p class="api-publication-date">Latest item: <time datetime="(\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z)">(\d{4}-\d\d-\d\d) UTC<\/time><\/p>/g,
    (tag, date, day) => {
      need(new Date(date).toISOString() === date && date.slice(0, 10) === day, 'routine-publication-date');
      count++;
      return count <= 2 ? '\0' : tag;
    });
  need(count === 4 && !text.includes('\0'), 'routine-publication-dates');
  return stable;
}

// Article critiques need the same proof, regardless of words in the title.
export function verifyRoutineContent(files, leaves, readBefore, readCandidate) {
  const verified = new Set();
  const delivered = new Map(leaves.map(row => [row.path, row]));
  for (const file of files.filter(path => path.endsWith('.html') || /^news\/.+\/critique\.json$/.test(path))) {
    if (file === 'api/index.html') {
      need(apiDates(readBefore(file)) === apiDates(readCandidate(file)), 'routine-publication-markup');
    } else {
      const row = delivered.get(file);
      need(isDeskContentPath(file) && row && row.sha256 === row.sourceSha256 &&
        row.bytes === row.sourceBytes, 'routine-unconfirmed-markup');
      const data = readCandidate(file);
      need(data.length === row.bytes && sha256(data) === row.sha256, 'routine-markup-changed');
    }
    verified.add(file);
  }
  return verified;
}

export function requireRoutineScope({ action, previous, candidate, files, priorInputs, currentInputs,
  priorWorker, currentWorker, verifiedContent = new Set() }) {
  need(action === 'promote' && isHash(previous, 40) && isHash(candidate, 40) && previous !== candidate,
    'routine-distinct-applications-required');
  need(Array.isArray(files) && files.length > 0 && files.every(file =>
    routinePath(file) || verifiedContent.has(file)), 'routine-protected-or-unknown-change');
  need(Array.isArray(priorInputs) && priorInputs.length > 0 && isDeepStrictEqual(priorInputs, currentInputs),
    'routine-account-inputs-changed');
  for (const key of ['workerBundleSha256', 'workerMetadataSha256']) {
    need(isHash(currentWorker?.[key]) && priorWorker?.[key] === currentWorker[key], 'routine-worker-changed');
  }
  const policy = releaseIdentityRequirements({ action, identityChanged: false, protectedSurface: true });
  need(policy.authenticatedJourney === false && policy.accessRegression === true, 'routine-access-policy');
}

export function assertHeldDelivery(report) {
  const { pages, staging, production, sitemap } = report;
  need(report.observation === 'attention' && pages?.published && pages.metadataFinalized === false &&
    ['incomplete', 'deferred'].includes(pages.accountResult) &&
    staging?.matchesCandidate && production?.matchesCandidate && staging.news && staging.news === production.news &&
    staging.reportMatchesApplication && production.reportMatchesApplication &&
    staging.reportState === 'hold' && production.reportState === 'hold' &&
    sitemap?.production > 0 && sitemap.production === sitemap.staging &&
    sitemap.onlyProduction === 0 && sitemap.onlyStaging === 0, 'public-delivery-unconfirmed');
  const s = pages.steps;
  need(s.request === 'success' && ['apply', 'record', 'finalize'].every(k => s[k] === 'skipped') &&
    ((pages.accountResult === 'deferred' && pages.conclusion === 'success' && s.receive === 'skipped') ||
     (pages.accountResult === 'incomplete' && pages.conclusion === 'failure' && s.receive === 'failure' &&
      pages.onlyAccountStepFailed === true)), 'public-account-state-unknown');
}
