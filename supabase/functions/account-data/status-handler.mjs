import { boundedBytes } from '../_shared/boundedBody.mjs';

const ORIGINS = new Map([
  ['https://fjnpzjjyhnpmunfoycrp.supabase.co', 'https://vaultsparkstudios.com'],
  ['http://gateway:8000', 'https://website.staging.vaultsparkstudios.com'],
  ['https://website-data.staging.vaultsparkstudios.com', 'https://website.staging.vaultsparkstudios.com'],
]);
const UUID = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const date = value => typeof value === 'string' && Number.isFinite(Date.parse(value));

// Only an explicit JSON null permits enrollment. A malformed or empty provider
// response must leave the account page in its retry state.
function publicStatus(job) {
  if (job === null) return null;
  if (typeof job?.id !== 'string' || !UUID.test(job.id)
    || !['requested', 'processing', 'erased', 'completed'].includes(job.state)
    || !date(job.requested_at)
    || (['erased', 'completed'].includes(job.state) && !date(job.erased_at))
    || (job.state === 'completed' && !date(job.completed_at))) throw Error('invalid_status');
  return {
    id: job.id, state: job.state, requested_at: job.requested_at,
    erased_at: date(job.erased_at) ? job.erased_at : null,
    completed_at: date(job.completed_at) ? job.completed_at : null,
  };
}

export function createStatusHandler({ base, serviceKey, fetchImpl = globalThis.fetch }) {
  const site = ORIGINS.get(base);
  const read = async (path, token, body) => {
    const response = await fetchImpl(base + path, {
      method: body ? 'POST' : 'GET', redirect: 'error', signal: AbortSignal.timeout(5000),
      headers: { apikey: serviceKey, authorization: 'Bearer ' + token, 'content-type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (response.status !== 200) {
      void response.body?.cancel().catch(() => {});
      if (!body && [401, 403].includes(response.status)) return null;
      throw Error('provider_unavailable');
    }
    return JSON.parse(new TextDecoder().decode(await boundedBytes(response.body, 128 * 1024, 5000)));
  };
  return async request => {
    const origin = request.headers.get('origin');
    const headers = {
      'cache-control': 'no-store', 'content-type': 'application/json; charset=utf-8',
      'x-content-type-options': 'nosniff', vary: 'Origin',
      'access-control-allow-methods': 'POST, OPTIONS',
      'access-control-allow-headers': 'authorization, content-type, apikey, x-client-info',
    };
    if (site && origin === site) headers['access-control-allow-origin'] = site;
    const reply = (status, data) => new Response(data ? JSON.stringify(data) : null, { status, headers });
    const unavailable = () => reply(503, { error: 'account_data_unavailable', retryable: true });
    if (!site || !serviceKey) return unavailable();
    if (origin !== null && origin !== site) return reply(403, { error: 'origin_not_allowed' });
    if (request.method === 'OPTIONS') return reply(204);
    if (request.method !== 'POST') return reply(405, { error: 'method_not_allowed' });
    const token = request.headers.get('authorization')?.match(/^Bearer (\S+)$/)?.[1];
    const unauthorized = () => reply(401, { error: 'unauthorized' });
    if (!token) return unauthorized();
    let body;
    try {
      body = JSON.parse(new TextDecoder().decode(await boundedBytes(request.body, 2048, 3000)));
    } catch (error) {
      return error?.message === 'body_too_large'
        ? reply(413, { error: 'request_too_large' }) : reply(400, { error: 'invalid_request' });
    }
    if (body?.action !== 'status' || Object.keys(body).length !== 1) {
      return reply(400, { error: 'invalid_request' });
    }
    try {
      // Match the shared account handler. The caller never supplies the lookup ID.
      const user = await read('/auth/v1/user', token);
      if (typeof user?.id !== 'string' || !UUID.test(user.id) || !user.email
        || !user.email_confirmed_at || user.is_anonymous) return unauthorized();
      const job = await read('/rest/v1/rpc/website_account_status', serviceKey, { p_user_id: user.id });
      return reply(200, { job: publicStatus(job) });
    } catch {
      return unavailable();
    }
  };
}
