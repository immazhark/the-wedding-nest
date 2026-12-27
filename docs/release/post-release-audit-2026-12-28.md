# Post-release audit — 28 Dec 2026

Read-only audit of production after #402. No Cloudflare setting, CSP rule or site code was changed. Browser results are Playwright emulation, not physical devices.

## Verified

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

## D3 — analytics script: root cause confirmed

- **What:** one `<script type="module" src="https://static.cloudflareinsights.com/beacon.min.js/…" data-cf-beacon=…>`, the Cloudflare Web Analytics (RUM) beacon.
- **Where it is added:** Cloudflare's edge, for the `theweddingnest.in` zone. The raw home page is 367 characters longer for a browser user agent, and that single tag is the whole difference. It appears on all 13 apex pages for a browser user agent. It never appears for curl, on workers.dev, in the source or in any built file.
- **Request:** Chromium reports the initiator as the HTML parser (the document itself), so no site script or browser tool adds it. The CSP blocks it on every page. No beacon is loaded and no analytics data is sent.
- **Not Zaraz:** no Zaraz code in the HTML, and `/cdn-cgi/zaraz/s.js` returns 404.
- **Likely reason it is on:** Cloudflare documents that Free-plan zones get RUM [enabled automatically](https://developers.cloudflare.com/speed/observatory/). That fits the site not being in the account's Web Analytics list, but the zone setting itself was not read.
- **Recommended fix (owner):** a Configuration Rule on the zone with [Disable Real User Monitoring](https://developers.cloudflare.com/rules/configuration-rules/settings/), for all incoming requests. Do not add the host to the CSP.

## D4 — 406 HTTP 5xx in 24 hours: open, not attributed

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

## Owner actions remaining

1. D3: add the Configuration Rule above.
2. D4: give read access to zone analytics (a read-only token, or the connected browser).
3. Physical iPhone, Android and screen-reader checks.
4. Compare the Resend DNS records with the Resend dashboard.
5. Optional: decide on HSTS.

Done, do not repeat: domains, HTTPS, `www` redirect, managed robots.txt. Phase B (indexing) and Phase C (intake) stay off and NO-GO.
