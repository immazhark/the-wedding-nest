# Production acceptance — website-only publication, 25 Dec 2026

Read-only acceptance of https://theweddingnest.in after the owner completed runbook steps A5–A8.
Every result below was observed directly on 25 Dec 2026 unless it is marked **owner-confirmed** or **pending**.

## Status

| Item | Status |
|---|---|
| Website-only publication (Phase A) | **LIVE.** GO, with the open defects below |
| Automated enquiry intake (Phase C) | **Off and NO-GO.** `POST /api/enquiry` → 503 `enquiries_disabled` |
| Search indexing (Phase B) | **Off and NO-GO.** `noindex, nofollow` meta and header on every page. robots.txt crawl block weakened by Cloudflare (see D2) |

## Deployment and source

- **Live version (verified with wrangler):** `the-wedding-nest` at 100 % = `2101cc8f-ab26-405d-9cdc-c6def5e294af`, created 2026-12-24T11:50:53Z (`2ba39c3` merged 11:05:03Z). Bindings: `ASSETS` and `ENQUIRIES_ENABLED="false"` only. Secrets: none. No D1.
- **Source (proven by content):** a clean clone of `2ba39c3` built with `PUBLIC_SITE_RELEASED=true` yields 13 HTML pages **byte-identical** to production. All 973 JS/CSS/font/JPG/WebP/SVG files are identical too. The 431 AVIF files match by name; their bytes differ because the encoder runs on a different platform. `c6023fc`→`2ba39c3` is docs-only, so the evidence cannot tell the two commits apart.
- **Rollback versions (verified to exist):** `4237914b-b342-4112-bfb9-23ba38342b79` (primary, design-preview build of `c6023fc`), `a1764a3f-9ed9-413c-a52c-7d94adeb21e8`, `c52fb9b4-b954-4376-b1e3-2641093b47c2` (design-preview build of `2ba39c3`), candidate `2763348c-b345-4c6c-9039-27a1f8c5ae18`. A full Phase A rollback also needs runbook step R3, which removes the build variable.

## A5–A8

| Step | Result |
|---|---|
| A5 DNS baseline | **Owner-confirmed.** It matches the 24 Dec public-DNS readback (no apex or `www` record) |
| A6 Custom domains | **Verified.** Apex and `www` resolve to Cloudflare (2 A and 2 AAAA records each). The apex serves the Worker; `www` redirects |
| A7 HTTPS/TLS | **Verified.** Google Trust Services WE6 certificate, valid 2026-12-24 → 2027-02-22. SAN covers `theweddingnest.in`, `www.theweddingnest.in` and `*.www.theweddingnest.in`. Certificate chain verifies. TLS 1.2 and 1.3 accepted. TLS 1.1 refused (protocol_version alert). HTTP → HTTPS is 301. No HSTS header (not requested) |
| A8 `www` → apex | **Verified.** 301 status. Path and query string kept. No loops |

### Redirect matrix

| Request | First response | Final | Hops |
|---|---|---|---|
| `http://theweddingnest.in/` | 301 → `https://theweddingnest.in/` | 200 | 1 |
| `https://theweddingnest.in/` | 200 | 200 | 0 |
| `http://www.theweddingnest.in/` | 301 → `https://theweddingnest.in/` | 200 | 1 |
| `https://www.theweddingnest.in/` | 301 → `https://theweddingnest.in/` | 200 | 1 |
| `http://www…/services/hyderabadi-wedding-catering/?utm_source=test&x=1` | 301 → same path and query on apex | 200 | 1 |
| `https://www…/plan-your-event/?a=1&b=two` | 301 → same path and query on apex | 200 | 1 |
| `https://www…/privacy` | 301 → apex `/privacy`, then 307 → `/privacy/` | 200 | 2 |

## Checks

- **Release smoke (pre-#402 version of the script):** `node scripts/release-smoke.mjs https://theweddingnest.in` returned PASS (exit 0). The hardened script in #402 now fails on robots.txt (D2), as intended.
- **Crawl:**
  - 12 public pages return 200 with the apex canonical, `noindex, nofollow` (meta and header) and the hash CSP.
  - All 1,387 referenced assets return 200.
  - Every page sends the same security headers: enforced CSP `frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'`, `nosniff`, `strict-origin-when-cross-origin`, a restrictive Permissions-Policy and COOP `same-origin`.
  - Unknown paths, `/admin`, `/.env` and `/wrangler.jsonc` return 404.
  - Minor: `/404` itself returns 200.
- **Operator routes:** `/operator`, `/operator/`, `/operator/enquiries`, `/api/operator` and `/api/enquiries` return 404 JSON with `noindex, nofollow, noarchive`. `/api/enquiry`: POST returns 503; GET, PUT and OPTIONS return 405.
- **Browser (Playwright Chromium; desktop 1440×900, iPhone 13 and Pixel 7 emulation):**
  - All 13 pages: no horizontal overflow, and axe reports 0 WCAG A/AA violations with the menu closed.
  - Lightbox: opens, moves with the arrow keys, closes with Escape, and returns focus to the tile.
  - Planner: 4 steps, then the hand-off. No personal fields and no non-GET request. The draft stays in localStorage only. WhatsApp hand-off to the founder line (`config.ts`) and an email hand-off.
- **Resend DNS (current values, not checked for change):** `send` has an MX record (`feedback-smtp.ap-northeast-1.amazonses.com`) and an SPF TXT record (`include:amazonses.com`). `resend._domainkey` has a DKIM TXT record. There is no DMARC record. The repo holds no earlier baseline, so "unchanged" is **pending owner comparison** with the Resend dashboard.

## Defects and status

| # | Defect | Status |
|---|---|---|
| D1 | **Mobile menu links invisible.** Services, Occasions and Approach draw ivory `#f6f1e8` on an ivory panel (1:1) on every page, on Pixel and iPhone, with and without reduced motion. Cause: the dark header's garnet panel rule loses the cascade to the later generic ivory rule (equal specificity) in `SiteHeader.astro`. Also present in candidate `2763348c`, so it is not a launch regression. Before: [production](screenshots/2026-12-25-mobile-menu-before-production.png). After: [candidate](screenshots/2026-12-25-mobile-menu-after-candidate.png) | **Fixed in #402, not yet released.** Regression spec `menu-contrast.spec.ts` fails on production (ratio 1) and passes on the candidate (ivory on garnet `#2a1015`) |
| D2 | **robots.txt crawl block undermined.** Cloudflare's managed robots.txt prepends `User-agent: *`, `Content-Signal: search=yes` and `Allow: /` before the site's `Disallow: /`. Under RFC 9309 the equal-length Allow wins, so crawling is permitted. Pages stay out of the index because of noindex. The old smoke check missed this because it accepted any `Disallow: /` line | **Detection fixed in #402.** **Pending owner:** turn off managed robots.txt for the zone, then re-run the smoke test |
| D3 | **Cloudflare Web Analytics beacon injected.** `static.cloudflareinsights.com/beacon.min.js` is added for browser user agents only. The page CSP blocks it, so every page logs a console error and no analytics data is sent | **Pending owner:** turn off automatic Web Analytics injection. No CSP or privacy change without separate approval. Claude re-checks the console after the owner's change |

## Release candidate for #402 (not deployed)

- Version `83a46161-0e24-4009-84bf-2dc01f82fcee`, 0 % traffic, alias https://release-42565c4-the-wedding-nest.mazharkhan-it.workers.dev. Built from a clean `42565c4` with `PUBLIC_SITE_RELEASED=true` and uploaded with `wrangler versions upload`. Bindings: `ASSETS`, `ENQUIRIES_ENABLED="false"`. Production stays `2101cc8f` at 100 %.
- Hardened `release-smoke.mjs` against the candidate: **PASS**. Mobile menu specs (Pixel 7 and iPhone 14 WebKit): 35 passed, 2 skipped, 2 failed. The 2 failures are `menu-geometry` "tracks the header when a narrow viewport reflows". It fails identically on production, so it is not caused by #402: the test expects the header to grow at 320 px, which only happens when the design-preview banner wraps. CI runs it against the preview-mode build, where it passes. Follow-up: make that assertion independent of the banner.
- Browser QA on the candidate, all 13 pages on desktop and mobile: 0 overflow, 0 axe violations, no console errors. Lightbox works. Planner: 4 steps, no personal fields, no non-GET request.

## Pending (not complete)

- Real-device (iOS Safari, Android Chrome) and screen-reader checks: not done. All browser results are emulation.
- HSTS: not set. Optional, owner decision (do not preload yet).
- Intake (Phase C) blockers unchanged: production D1, secrets, Turnstile, Access, limiter, retention, real email delivery, staging migrations 0006/0007.
- Indexing (Phase B) blockers unchanged: owner approval, D2 resolved, `workers_dev`/`preview_urls` off, `PUBLIC_ALLOW_INDEXING`, Search Console.
