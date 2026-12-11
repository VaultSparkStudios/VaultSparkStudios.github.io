// www.vaultsparkstudios.com -> https://vaultsparkstudios.com (301, path and query kept).
//
// The security headers (HSTS preload, CSP, frame and permissions policies) are set by the
// apex Worker, whose routes cover vaultsparkstudios.com only. Without this Worker the www name
// reached the Pages origin directly and served the site with none of them (Obelisk finding,
// 2026-12-10). A redirect is the smaller change: the apex owns every header.
//
// This Worker carries no identity, session or content logic, so it sits outside the
// production identity hold's blast radius.

export const APEX = 'https://vaultsparkstudios.com';

export function redirectTarget(requestUrl) {
  const url = new URL(requestUrl);
  return APEX + url.pathname + url.search;
}

export default {
  fetch(request) {
    return new Response(null, {
      status: 301,
      headers: {
        location: redirectTarget(request.url),
        'strict-transport-security': 'max-age=31536000; includeSubDomains; preload',
        'cache-control': 'public, max-age=3600',
      },
    });
  },
};
