// Pure diagnostic result semantics. Importing this module performs no provider,
// credential, filesystem or process work, including for isolated --help checks.
export function isEndpointUnavailable(result) {
  if (!result || result.ok) return false;
  if (result.state !== 'http-error') return false;
  return /^HTTP (502|503|504)\b/.test(String(result.reason || ''))
    || /failed to find endpoint candidates/i.test(String(result.reason || ''));
}

export function classify(result) {
  if (result && result.ok) return 'servable';
  if (isEndpointUnavailable(result)) return 'unservable';
  const reason = String(result?.reason || '');
  if (result?.state === 'http-error' && reason.startsWith('HTTP 404') && /model/i.test(reason)) return 'unservable';
  return 'unmeasured';
}

export function authoringAvailability(rows) {
  const answered = rows.filter((row) => row.verdict === 'servable').length;
  if (answered) return answered === rows.length ? 'available' : 'degraded';
  // An observed HTTP/quota refusal proves a service failure, without making
  // missing credentials, transport failures or empty answers model retirements.
  return rows.some((row) => row.verdict === 'unservable'
    || row.state === 'http-error' || row.state === 'rate-limited') ? 'unavailable' : 'unmeasured';
}

export function probeExitCode(summary) {
  if (summary.unservable.length) return 1;
  return summary.servable.length > 0 && summary.unmeasured.length === 0 ? 0 : 2;
}
