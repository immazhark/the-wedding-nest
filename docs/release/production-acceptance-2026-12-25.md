# Production release record — website-only publication (from 25 Dec 2026)

This is the one authoritative release record, newest section first.

Read-only acceptance of https://theweddingnest.in after the owner completed runbook steps A5–A8.
Results in the 25 Dec sections were observed directly on 25 Dec 2026 unless it is marked **owner-confirmed** or **pending**.

## Release of #404 and closure of D3 — 28 Dec 2026 (times in UTC)

| Item | Result |
|---|---|
| Change | #404 (docs only), approved head `3271a7a`, squash-merged 01:53:55 → **`2873444`** |
| Deployment | **`d17d52fe-5a45-4717-a568-94019deb32a4`** at 100 %, created 01:54:50; still active when D3 was checked. Rollback target `de2586a9-a168-4a3c-a52d-1f4457612b44` |
| Exact-main CI | Run 52205475913 on `2873444`: success |
| Pages | 13 pages and robots.txt byte-identical before and after the merge, and again after the Cloudflare rule |
| Smoke, redirects, intake | PASS. Three 301s to the apex keep path and query. `POST /api/enquiry` → 503; GET, PUT, OPTIONS → 405. noindex header and meta, robots `Disallow: /` and CSP unchanged |

### D3 closed

- **Fix (owner, Cloudflare dashboard):** Configuration Rule "TWN - Disable Real User Monitoring", all incoming requests, Disable RUM, active. No CSP, code or test was changed. The rule itself is owner-confirmed; the effect below was measured.
- **HTML (02:21:57):** no beacon on any of the 13 pages, with a browser user agent and with a plain client.
- **Browser requests (by 02:25:22):** 39 of 39 checks passed (13 pages; desktop Chromium, Pixel 7, iPhone 14 WebKit): no third-party request, no `/cdn-cgi/rum` request, no CSP refusal in the console.
- **Acceptance on the apex (from 02:23:21):** 91 tests, **88 passed, 0 failed, 3 skipped** (mobile-only tests on desktop). All 24 console gates that failed before now pass; they include axe and overflow. The earlier record says 82 passed and 3 skipped; its exact test list was not recorded, so this run used the larger set: all six acceptance specs, without `planner-release` on WebKit.

**Owner's manual check (28 Dec):** the rule is active for all incoming requests; the home page console shows no CSP, beacon or JavaScript error; with the browser cache off, no request matches `beacon`. One `Permissions-Policy` warning remained (below).

### D4 closed — no application failure

| Class | 24–25 Dec | Latest 24 h (28 Dec) | Origin |
|---|---|---|---|
| HTTP 530, DNS error | 402 | 0 | Cloudflare edge; the Worker did not answer |
| HTTP 503, all on `/api/enquiry` | 11 | 7 | Expected refusal while intake is off |
| Any other 5xx | 0 | 0 | — |
| **Total** | **413** | **7** | |

The counts are the owner's dashboard readings. The first report of 406 was an earlier reading. Implementation evidence:

- **503 is deliberate:** `src/worker/enquiry.ts` answers every POST with 503 `enquiries_disabled` unless `ENQUIRIES_ENABLED` is exactly `"true"`. The live version has `"false"`, and a live POST returned that body (02:54:55 UTC). Unit tests cover it. Unexpected errors have a different status and log outcome (500, `internal_error`).
- **Visitors do not cause it:** the released planner is contact-only. Its test completes the whole planner and fails on any non-GET or `/api/` request; it passed on the apex, desktop and mobile. Our own checks do POST: each smoke run makes one.
- **Limit:** the exact cause of each 530 was not established. They fall in the period when the domains were set up, and some requests were for hostnames that were never published. Unknown hostnames do not resolve now, and there is no wildcard DNS record.
- **Suspicious requests:** they targeted unintended hostnames and development paths. No successful exploitation was established. This is not a complete security assessment.

### Obsolete `interest-cohort` directive

The warning came from our own header (`src/lib/site/seo-files.ts`). The feature was withdrawn, so browsers reject the name and the directive protected nothing. Only that directive is removed; camera, microphone, geolocation, payment and USB stay denied. A unit test now checks the exact header.

### Findings from the wider WebKit run

An extra run also put `planner-release` on emulated WebKit, which the project configuration excludes. No site regression was found:

- **Report-only CSP notice:** WebKit logs that the report-only policy has no `report-to`, so it has no effect there. The enforced policy is not affected. Backlog item 15.
- **`menu-geometry` race:** the test read the gap in a second call, after the menu had already re-attached. It failed on both origins; with the measurement in one call it passed 20 of 20.
- **Keyboard test:** Playwright's WebKit does not Tab to links (known limit in `playwright.config.ts`). A real iPhone check is in [manual-checks.md](manual-checks.md).
- **Preview of the merged #404 branch:** `26fb7ef2` returns Cloudflare error 1101 on every path, static files included. Production and six other versions return 200. Cause not established; it is on workers.dev, outside the D4 zone.

## Post-release audit and stabilization — 28 Dec 2026

Read-only checks. No Cloudflare setting, CSP rule or site code was changed. Browser results are Playwright emulation, not physical devices. Open actions live only in [post-launch-backlog.md](post-launch-backlog.md).

### Release of #403 and acceptance

| Item | Result |
|---|---|
| Change | #403 squash-merged 2026-12-27T23:44:11Z → **`00822ff`**. Two test files only; no runtime, dependency, security or Worker configuration change |
| Deployment | **`de2586a9-a168-4a3c-a52d-1f4457612b44`** at 100 %, created 23:44:45Z. Bindings `ASSETS`, `ENQUIRIES_ENABLED="false"` |
| Rollback target | `f7a596e1-bbce-4039-888a-e10d675b40fd` (`aa54aed`), then `2101cc8f` |
| Hardened smoke | PASS |
| Acceptance specs | Planner release, menu contrast, focus and geometry, lightbox, navigation fallback; desktop Chromium, Pixel 7, iPhone 14 WebKit. **workers.dev: 82 passed, 0 failed.** **Apex: 58 passed, 24 failed.** All 24 are the console gate, each with one message: the D3 beacon blocked by CSP. 3 skipped on both (mobile-only tests on desktop) |
| Links | Telephone, email and WhatsApp (founder line) links on all 13 pages; second telephone line on 3, second WhatsApp line on 1. Every internal link target returns 200 |
| Redirects | One 301 to the apex from `http://`, `http://www` and `https://www`, path and query kept |
| Performance | Lighthouse run 52190020169 on the apex, mobile lab, 5/5 valid runs per page. Home: score 95, LCP median **2,686 ms** (2,569–2,733), CLS 0. Planner: score 98, LCP median **2,004 ms** (1,936–2,031), CLS 0. Both medians are slightly above the earlier ones (home 2,501–2,627, planner 1,736–1,959) but inside the earlier run-to-run spread (home runs up to 2,863), so a regression is neither shown nor excluded. One home run had 894 ms TBT; the other four had 1–6 ms. The 1.8 s budget is still not met (#399) |

The docs-only merge of #404 rebuilds the same site. Its commit, CI run and version are recorded on that PR.

### Audit of `f7a596e1` (before #403)

| Item | Result |
|---|---|
| Deployment | `f7a596e1-bbce-4039-888a-e10d675b40fd` at 100 %, created 2026-12-24T23:10:17Z (`wrangler deployments status`). GitHub's Workers Builds check on `aa54aed` names the same version ID |
| Exact-main CI | Run 51683890522 on `aa54aed`: verify, cross-browser-layout, secret-scan, editorial-fixtures all success |
| Provenance | All 13 pages (12 public and the not-found page) are byte-identical to a clean `PUBLIC_SITE_RELEASED=true` build of `aa54aed`, on the apex and on workers.dev (non-browser user agent) |
| Hardened smoke | PASS on the apex and on workers.dev; self-tests 14/14 |
| robots.txt | No query string: only `User-agent: *` / `Disallow: /`. D2 stays closed |
| Redirects | `http://` apex, `http://www` and `https://www` → one 301 to the apex; path and query kept |
| Pages | 13 pages × desktop 1440×900, Pixel 7 (Chromium), iPhone 14 (WebKit): noindex meta and header, hash CSP, 0 overflow, 0 HTTP errors. Axe (WCAG 2 A/AA): 0 violations on desktop and Pixel 7. The first WebKit pass timed out on `/` and the planner while a local image build used the CPU; both passed when rerun |
| Mobile menu | Section links 15.77:1 on all 13 pages, Pixel 7 and iPhone 14; 0 axe violations in the open menu. (The 14.84:1 recorded on 25 Dec is that probe's minimum over 4 links) |
| Assets | 1,424 built files requested: 1,419 returned 200 and 2 failed on the client side, then returned 200 on retry. The 3 `operator/` files return 404, as designed. No 5xx |
| Intake | `ENQUIRIES_ENABLED="false"`, bindings `ASSETS` only, no secrets. `POST /api/enquiry` → 503 `enquiries_disabled`; GET, PUT, OPTIONS → 405; operator routes → 404 |

### D3 — analytics script: root cause confirmed (closed later on 28 Dec, see above)

- **What:** one `<script type="module" src="https://static.cloudflareinsights.com/beacon.min.js/…" data-cf-beacon=…>`, the Cloudflare Web Analytics (RUM) beacon.
- **Where it is added:** Cloudflare's edge, for the `theweddingnest.in` zone. The raw home page is 367 characters longer for a browser user agent, and that single tag is the whole difference. It appears on all 13 apex pages for a browser user agent. It never appears for curl, on workers.dev, in the source or in any built file.
- **Request:** Chromium reports the initiator as the HTML parser (the document itself), so no site script or browser tool adds it. The CSP blocks it on every page. No beacon is loaded and no analytics data is sent.
- **Not Zaraz:** no Zaraz code in the HTML, and `/cdn-cgi/zaraz/s.js` returns 404.
- **Likely reason it is on:** Cloudflare documents that Free-plan zones get RUM [enabled automatically](https://developers.cloudflare.com/speed/observatory/). That fits the site not being in the account's Web Analytics list, but the zone setting itself was not read.
- **Recommended fix (owner):** a Configuration Rule on the zone with [Disable Real User Monitoring](https://developers.cloudflare.com/rules/configuration-rules/settings/), for all incoming requests. Do not add the host to the CSP.

### D4 — 406 HTTP 5xx in 24 hours: open, not attributed (closed later on 28 Dec, see above)

- **Confirmed:** the only 5xx reproduced on production is the deliberate 503 from `POST /api/enquiry`. With intake off, the code has one other 5xx path, a catch-all 500. Pages, assets, unknown paths, wrong methods and redirects gave none. A 55-second Worker tail saw no invocations.
- **QA explains only part:** each smoke run makes one refused POST and the 24 Dec crawl made two. The QA found in this computer's session logs adds up to tens, not 406.
- **Hypotheses, unproven:** bots posting to `/api/enquiry`; Cloudflare-generated 52x/530 errors while the domains and `www` redirect were being set up on 24 Dec.
- **Blocked:** paths, hosts, status codes and times need zone analytics. The Wrangler login has no analytics scope and the browser extension was not connected. Cloudflare [keeps this dataset](https://developers.cloudflare.com/analytics/graphql-api/limits/) for at least 31 days, so it can still be recovered.

Query to run with a read-only analytics token (not yet run; field names to be confirmed against the live schema), one 24-hour window at a time from 24 Dec:

```graphql
query ($zone: string, $from: Time, $to: Time) {
  viewer {
    zones(filter: { zoneTag: $zone }) {
      httpRequestsAdaptiveGroups(
        limit: 1000
        filter: { datetime_geq: $from, datetime_lt: $to, edgeResponseStatus_geq: 500 }
        orderBy: [count_DESC]
      ) {
        count
        dimensions {
          datetimeHour
          clientRequestHTTPHost
          clientRequestHTTPMethodName
          clientRequestPath
          edgeResponseStatus
          originResponseStatus
        }
      }
    }
  }
}
```

If the errors are POSTs to `/api/enquiry` with status 503, they are the intended refusal and need no fix. Any other path or a 52x status is a real fault to investigate.

## Release of #402 — production acceptance (25 Dec 2026, IST; times below UTC)

| Item | Result |
|---|---|
| Pre-flight | **Verified.** PR head `828aa6f` = reviewed head; CI run 51663236721 success on that SHA; `main` unchanged at `2ba39c3`; no wrangler, package, Astro or workflow change; `2101cc8f` at 100 % before merge |
| Merge | #402 squash-merged 2026-12-24T23:09:36Z → **`aa54aed`**. Tree `4ec9170` identical to the reviewed head's tree |
| Exact-main CI | Run 51683890522 on `aa54aed`: verify, cross-browser-layout, editorial-fixtures, secret-scan all **success** |
| Deployment | Workers Builds `the-wedding-nest` build `d11d37c3` on `aa54aed`: success. New version **`f7a596e1-bbce-4039-888a-e10d675b40fd`** created 23:10:17Z (41 s after merge), **100 %** (`wrangler deployments list`). Bindings `ASSETS`, `ENQUIRIES_ENABLED="false"` only; no secrets, no D1 |
| Provenance (by content) | A clean `aa54aed` clone built with `PUBLIC_SITE_RELEASED=true`: all 12 public HTML pages and all 10 JS/CSS bundles **byte-identical** to production. AVIF files match by content-hashed name; bytes differ (platform encoder), as on 24 Dec. `/404.html` (307) and `/operator/` (Worker 404) are not served as files, as designed |
| Rollback target | `2101cc8f-ab26-405d-9cdc-c6def5e294af` (`2ba39c3`, released build), then the versions listed below. Not used: no release-induced regression |
| Hardened smoke | `node scripts/release-smoke.mjs https://theweddingnest.in` (script at `aa54aed`): **PASS**, exit 0, before and after the deploy. robots.txt now serves only the site's own `User-agent: * / Disallow: /` |
| Assets | All 1,419 same-origin URLs referenced by the 12 pages (pages, `src`, `srcset`, `href`, `poster`) return 200 |
| Mobile menu (D1) | **Fixed in production.** Direct probe, Pixel 7 (Chromium) and iPhone 13 (WebKit), normal and reduced motion, on `/`, catering and planner: 4 visible links, minimum contrast **14.84:1** (AA needs 4.5:1), first link navigates. 24/24 checks. [After (production)](screenshots/2026-12-25-mobile-menu-after-production.png); [before](screenshots/2026-12-25-mobile-menu-before-production.png) |
| Menu, lightbox, navigation specs | `menu-contrast`, `menu-focus-transaction`, `menu-geometry`, `lightbox-geometry`, `navigation-fallback` against production, Pixel 7 + iPhone WebKit, 1 worker: **24 passed, 2 failed**. Both failures are the known `menu-geometry` banner assumption (fixed in #403). A first parallel run timed out in WebKit `page.goto` while a 13-minute local build ran at the same time; serial rerun clean, WebKit loads production in about 3 s |
| Released planner | `planner-release.spec.ts` against production, desktop + Pixel 7: **28 passed** (four steps, no personal fields, hand-off carries choices only, keyboard, no preview wording, privacy text, noindex). **24 failed**, all on the console gate, with one message only: the D3 beacon blocked by CSP |
| Layout, axe, motion | Evidence probe with only `static.cloudflareinsights.com` aborted (D3; spec unchanged): 12 pages × desktop 1440×900 / Pixel 7 × normal / reduced motion = **48/48**: 0 axe violations (WCAG 2.2 AA tags, all impacts), 0 horizontal overflow, 0 other console errors |
| Redirects | `http://` apex, `https://www`, `http://www` → one 301 to `https://theweddingnest.in`, path and query kept (`?x=1&y=2`, `?ref=a%20b`) |
| Headers | Enforced CSP `frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'` plus the meta hash CSP, `nosniff`, `strict-origin-when-cross-origin`, Permissions-Policy, COOP `same-origin`, `x-robots-tag: noindex, nofollow`. HSTS still off (owner decision) |
| Intake and operator | `POST /api/enquiry` 503; `GET` 405. `/operator`, `/operator/`, `/api/operator`, `/api/operator/enquiries`, `/api/operator/delivery-overview`, `/api/operator/delivery-held`, `/admin` → 404 |
| Verdict | **ACCEPTED.** Released and accepted. One external finding remains: D3 |

## Status

| Item | Status |
|---|---|
| Website-only publication (Phase A) | **LIVE.** GO, with the open defects below |
| Automated enquiry intake (Phase C) | **Off and NO-GO.** `POST /api/enquiry` → 503 `enquiries_disabled` |
| Search indexing (Phase B) | **Off and NO-GO.** `noindex, nofollow` meta and header on every page. robots.txt `Disallow: /` intact again (D2 resolved 25 Dec) |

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
| D1 | **Mobile menu links invisible.** Services, Occasions and Approach draw ivory `#f6f1e8` on an ivory panel (1:1) on every page, on Pixel and iPhone, with and without reduced motion. Cause: the dark header's garnet panel rule loses the cascade to the later generic ivory rule (equal specificity) in `SiteHeader.astro`. Also present in candidate `2763348c`, so it is not a launch regression. Before: [production](screenshots/2026-12-25-mobile-menu-before-production.png). After: [candidate](screenshots/2026-12-25-mobile-menu-after-candidate.png) | **Fixed and released** (`aa54aed`, version `f7a596e1`, 25 Dec). Production contrast 14.84:1 on Pixel and iPhone, both motion modes |
| D2 | **robots.txt crawl block undermined.** Cloudflare's managed robots.txt prepends `User-agent: *`, `Content-Signal: search=yes` and `Allow: /` before the site's `Disallow: /`. Under RFC 9309 the equal-length Allow wins, so crawling is permitted. Pages stay out of the index because of noindex. The old smoke check missed this because it accepted any `Disallow: /` line | **Resolved (observed 25 Dec, before and after the #402 deploy).** robots.txt serves only the site's file to curl and browser user agents; the hardened smoke check passes. No dashboard change was made by Claude |
| D3 | **Cloudflare Web Analytics beacon injected.** `static.cloudflareinsights.com/beacon.min.js` is added for browser user agents only. The page CSP blocks it, so every page logs a console error and no analytics data is sent | **Still present after the #402 deploy (25 Dec).** Every page logs one CSP error for the beacon in Chromium; it fails the console gates in `site.spec` and `planner-release.spec`. Not suppressed, not counted as passed. **Pending owner:** turn off automatic Web Analytics injection. No CSP or privacy change without separate approval |

## Release candidate for #402 (superseded by the release above)

- Version `83a46161-0e24-4009-84bf-2dc01f82fcee`, 0 % traffic, alias https://release-42565c4-the-wedding-nest.mazharkhan-it.workers.dev. Built from a clean `42565c4` with `PUBLIC_SITE_RELEASED=true` and uploaded with `wrangler versions upload`. Bindings: `ASSETS`, `ENQUIRIES_ENABLED="false"`. Production stays `2101cc8f` at 100 %.
- Hardened `release-smoke.mjs` against the candidate: **PASS**. Mobile menu specs (Pixel 7 and iPhone 14 WebKit): 35 passed, 2 skipped, 2 failed. The 2 failures are `menu-geometry` "tracks the header when a narrow viewport reflows". It fails identically on production, so it is not caused by #402: the test expects the header to grow at 320 px, which only happens when the design-preview banner wraps. CI runs it against the preview-mode build, where it passes. Follow-up: make that assertion independent of the banner.
- Browser QA on the candidate, all 13 pages on desktop and mobile: 0 overflow, 0 axe violations, no console errors. Lightbox works. Planner: 4 steps, no personal fields, no non-GET request.

## Pending (not complete)

- Real-device (iOS Safari, Android Chrome) and screen-reader checks: not done. All browser results are emulation.
- HSTS: not set. Optional, owner decision (do not preload yet).
- Intake (Phase C) blockers unchanged: production D1, secrets, Turnstile, Access, limiter, retention, real email delivery, staging migrations 0006/0007.
- Indexing (Phase B) blockers unchanged: owner approval, D2 resolved, `workers_dev`/`preview_urls` off, `PUBLIC_ALLOW_INDEXING`, Search Console.
