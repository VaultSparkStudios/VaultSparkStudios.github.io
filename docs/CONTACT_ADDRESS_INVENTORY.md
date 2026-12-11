# Published contact addresses — inventory (S422, 2026-12-11)

Purpose: list every email address this website publishes, and where, so the planned move to
Envolt agent addresses is one change per address. **No address has been switched.** Studio
direction D-S445.1 item 4: inventory now, switch later.

Method: every served file (`git ls-files`, excluding docs, tests, scripts, context, logs and
other non-served folders) was scanned for `@vaultsparkstudios.com` addresses. Five addresses
are published. No personal mailbox address appears on any served page.

| Address | Purpose on the site | Served files | Where it comes from |
|---|---|---|---|
| `news@vaultsparkstudios.com` | The Desk byline/contact and The Desk Dispatch sender | 278 (227 story pages, 47 persona pages, `news/`, `news/subscribed/`, `dispatch/`, home) | Generated: `scripts/generate-news-pages.mjs`, `scripts/build-desk-dispatch-digest.mjs`, `scripts/deploy-desk-dispatch.mjs` |
| `founder@vaultsparkstudios.com` | Legal, privacy, rights and general contact | 15 pages + 3 scripts: `contact/`, `privacy/`, `terms/`, `cookies/`, `data-deletion/`, `dmca/`, `rights/`, `subscription-terms/`, `accessibility/`, `trust/`, `faq/` (+ `data/faq.json`), `assets/contact-page.js` (+ its shell copy), `assets/hydration-timeout.js`, `assets/admin-ignis-spend.js` | Hand-written pages; build scripts `probe-uptime.mjs`, `send-regression-alert.mjs` use it as an operator recipient, not as published copy |
| `press@vaultsparkstudios.com` | Press and media contact | `press/` | Hand-written; checked by `scripts/probe-press-email.mjs`, derived in `scripts/derive-registry-surfaces.mjs` |
| `studio@vaultsparkstudios.com` | Studio contact in agent and investor surfaces | `agents.json`, `press/`, `investor-portal/profile/` | Generated: `scripts/build-agents-json.mjs`; `scripts/push-dispatch.mjs` |
| `security@vaultsparkstudios.com` | Vulnerability reports | `.well-known/security.txt`, `api/security-posture.json`, `api/status-proof.json` | Generated: `scripts/build-security-posture.mjs` |

## How to switch an address later

1. Change the generator constants listed in the right-hand column, then the hand-written pages
   for that address (a repo-wide replace of the exact address, limited to the served files above).
2. Run `npm run build`, then `npm run build:check`.
3. Prove the new address receives mail and can reply as itself before publishing
   (Studio canon D-S259.2: reachability plus correct reply identity).
4. `.well-known/security.txt` carries an `Expires` field: regenerate it with the new contact.

Re-run the scan before switching: `node .cache/S422/email-inventory.mjs` reproduces this table
(scratch tool; copy it into `scripts/` if it becomes recurring).
