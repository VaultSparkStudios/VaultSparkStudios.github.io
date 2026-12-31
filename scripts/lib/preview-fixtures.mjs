/**
 * Sample data for browser tests on the local preview.
 *
 * Public pages read the live member database from the browser. Without this,
 * every local or hosted browser run spends the same read allowance visitors
 * depend on, and test results change with live activity. In fixture mode the
 * preview rewrites the production data address to its own origin and answers
 * those reads with the synthetic rows below. Files on disk never change.
 *
 * Nothing here is a real member. Unknown tables answer 404 and writes answer
 * 403, so a new query shows up as a failed read instead of reaching production.
 */
export const PRODUCTION_DATA_ORIGIN = 'https://fjnpzjjyhnpmunfoycrp.supabase.co';
export const FIXTURE_PREFIX = '/__fixture';
const LOOPBACK = new Set(['127.0.0.1', 'localhost', '::1']);

/** Fixture mode is an explicit choice and only valid on this machine. */
export function fixturesEnabled(env = process.env, host = '127.0.0.1') {
  const flag = env.LOCAL_PREVIEW_FIXTURES;
  if (flag === undefined || flag === '' || flag === '0') return false;
  if (flag !== '1') throw new Error('LOCAL_PREVIEW_FIXTURES must be 1 or 0');
  if (!LOOPBACK.has(host)) throw new Error('Preview fixtures only run on a loopback host');
  return true;
}

/** Point browser code at the preview's own sample data. */
export function rewriteDataOrigin(source, origin) {
  return source.replaceAll(PRODUCTION_DATA_ORIGIN, origin + FIXTURE_PREFIX);
}

const AT = '2026-09-01T12:00:00.000Z';
const id = n => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const members = [
  { id: id(1), username: 'Sample Keeper', points: 3200, is_sparked: true, plan_key: 'vault_sparked', achievements: [], created_at: AT },
  { id: id(2), username: 'Sample Scout', points: 640, is_sparked: false, plan_key: 'free', achievements: [], created_at: AT },
  { id: id(3), username: 'Sample Initiate', points: 25, is_sparked: false, plan_key: 'free', achievements: [], created_at: AT },
];

/** Tables the public pages read. Empty lists exercise the real empty states. */
export const FIXTURE_TABLES = {
  public_leaderboard: members,
  vault_members: members,
  challenge_submissions: [
    { id: id(11), member_id: id(1), created_at: AT },
    { id: id(12), member_id: id(2), created_at: AT },
  ],
  game_sessions: [
    { id: id(21), game_slug: 'call-of-doodie', played_at: AT },
    { id: id(22), game_slug: 'franchise-architect', played_at: AT },
  ],
  game_scores: [],
  challenges: [],
  fan_art_submissions: [],
  fan_art_vote_counts: [],
  fan_art_votes: [],
  member_follows: [],
  polls: [],
  poll_votes: [],
  event_rsvps: [],
  investors: [],
  classified_files: [],
};

const json = (status, body, headers = {}) => ({
  status,
  headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Preview-Fixture': 'synthetic', ...headers },
  body: JSON.stringify(body),
});
const RESERVED = new Set(['select', 'order', 'limit', 'offset', 'or', 'and', 'on_conflict', 'columns']);

function matches(row, column, filter) {
  if (!(column in row)) return true;
  const dot = filter.indexOf('.');
  const operator = filter.slice(0, dot), value = filter.slice(dot + 1), actual = row[column];
  switch (operator) {
    case 'eq': return String(actual) === value;
    case 'neq': return String(actual) !== value;
    case 'gt': return actual > (typeof actual === 'number' ? Number(value) : value);
    case 'gte': return actual >= (typeof actual === 'number' ? Number(value) : value);
    case 'lt': return actual < (typeof actual === 'number' ? Number(value) : value);
    case 'lte': return actual <= (typeof actual === 'number' ? Number(value) : value);
    case 'in': return value.replace(/^\(|\)$/g, '').split(',').map(v => v.replace(/^"|"$/g, '')).includes(String(actual));
    default: return true;
  }
}

/** Answer one request under the fixture prefix, or null when it is not ours. */
export function fixtureResponse({ method = 'GET', url, prefer = '' }) {
  if (!url.pathname.startsWith(FIXTURE_PREFIX + '/')) return null;
  const route = url.pathname.slice(FIXTURE_PREFIX.length);
  if (method !== 'GET' && method !== 'HEAD') return json(403, { message: 'Preview sample data is read-only' });
  if (route === '/auth/v1/health') return json(200, { name: 'preview-fixture' });
  const table = /^\/rest\/v1\/([a-z_]+)$/.exec(route)?.[1];
  if (!table || !Object.hasOwn(FIXTURE_TABLES, table)) return json(404, { message: 'No preview sample data for this request' });

  const query = url.searchParams;
  let rows = FIXTURE_TABLES[table].filter(row => [...query].every(([column, filter]) => RESERVED.has(column) || matches(row, column, filter)));
  const total = rows.length;
  const [column, direction] = (query.get('order') || '').split(',')[0].split('.');
  if (column) rows = [...rows].sort((a, b) => (a[column] < b[column] ? -1 : a[column] > b[column] ? 1 : 0) * (direction === 'desc' ? -1 : 1));
  const limit = Number.parseInt(query.get('limit') || '', 10);
  const offset = Number.parseInt(query.get('offset') || '0', 10) || 0;
  rows = rows.slice(offset, Number.isInteger(limit) ? offset + limit : undefined);
  const select = query.get('select');
  if (select && select !== '*' && /^[a-z_,]+$/.test(select)) {
    const columns = select.split(',');
    rows = rows.map(row => Object.fromEntries(columns.map(name => [name, row[name] ?? null])));
  }
  const counted = /count=exact/.test(prefer);
  const range = rows.length ? `${offset}-${offset + rows.length - 1}` : '*';
  return json(counted && rows.length < total ? 206 : 200, rows, counted ? { 'Content-Range': `${range}/${total}` } : {});
}
