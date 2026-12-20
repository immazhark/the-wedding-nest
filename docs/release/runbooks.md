# Publication phases and runbooks (prepared 20 Dec 2026, not executed)

Read-only facts these steps rely on:

- `wrangler.jsonc` has no `routes`; `workers_dev` and `preview_urls` are both `true`; `ENQUIRIES_ENABLED` is `"false"`.
- Workers Builds deploys `main` to production.
- Build-time `PUBLIC_*` variables are set in the Workers Builds settings. Wrangler cannot read them, so the owner checks them in the dashboard.
- The site's canonical host is `https://theweddingnest.in/` (apex).

## Phase A — website-only (conditional GO)

| | |
|---|---|
| Gates | Owner approvals: merge #398 and #397; performance exception; domain attachment; final release decision |
| Build config | `PUBLIC_SITE_RELEASED=true`. `PUBLIC_ENQUIRIES_ENABLED`, `PUBLIC_TURNSTILE_SITE_KEY` and `PUBLIC_ALLOW_INDEXING` **unset** |
| Runtime config | `ENQUIRIES_ENABLED=false` (from `wrangler.jsonc`, unchanged). No secrets, no D1 |
| Acceptance | `node scripts/release-smoke.mjs https://theweddingnest.in` prints PASS. HTTPS is valid. `www` redirects to the apex with 301. `x-robots-tag: noindex` is still sent |
| Rollback | [Rollback runbook](#rollback-runbook) |

## Publication runbook (Phase A)

About 45–60 minutes of elapsed time, mostly waiting for builds and the certificate.

1. **Merge #398** (after approval and green `verify`). Wait for Workers Builds to finish (about 2 min). It is still the design preview, because the variable is not set yet.
   Record the new version: `npx wrangler deployments list --name the-wedding-nest`.
   The rollback target stays `8c1ad416-d0eb-4c2d-8e1d-ec9e07e15517`.
2. **Merge #397.** Docs, tests and CI only; its build changes nothing visible.
3. **Set the build variable.** Dashboard → Workers & Pages → `the-wedding-nest` → Settings → Build → Variables: add `PUBLIC_SITE_RELEASED` = `true`. Confirm the other three `PUBLIC_*` names are absent. Then retry the latest `main` build (about 3 min).
   *Order matters:* setting the variable before #398 merges would publish the old pre-launch form as if released.
4. **Smoke on workers.dev:** `node scripts/release-smoke.mjs https://the-wedding-nest.mazharkhan-it.workers.dev` must print PASS. If not, stop and roll back (step R2).
5. **Record DNS.** Dashboard → `theweddingnest.in` → DNS → Records: screenshot or export the record list. On 20 Dec the public DNS showed no records at all. Any record that exists at publication time (MX, TXT) must remain unchanged.
6. **Attach the domains.** Worker → Settings → Domains & Routes → Add → Custom Domain:
   - `theweddingnest.in`
   - `www.theweddingnest.in`

   Cloudflare creates the proxied DNS records and the certificate itself. It fails if a conflicting record already exists, and then nothing is replaced silently.
7. **Redirect `www` to the apex.** Zone → Rules → Redirect Rules (free plan):
   - match: hostname equals `www.theweddingnest.in`;
   - action: dynamic redirect to `concat("https://theweddingnest.in", http.request.uri.path)`;
   - status 301; preserve the query string.
8. **Verify HTTPS and host:**
   - `curl -sI https://theweddingnest.in/` gives 200 with a valid certificate.
   - `curl -sI http://theweddingnest.in/` redirects to https.
   - `curl -sI https://www.theweddingnest.in/plan-your-event/` gives a 301 to `https://theweddingnest.in/plan-your-event/`.
   - Canonical tags already point to the apex.
9. **Smoke on the domain:** `node scripts/release-smoke.mjs https://theweddingnest.in` must print PASS.
10. **Confirm the domain survives a deploy.** After the next Workers Builds deploy, check that `theweddingnest.in` is still listed under Domains & Routes and that step 9 still passes. Wrangler leaves dashboard-added custom domains alone when the config has no `routes`. Moving the domains into `wrangler.jsonc` is a separate, approved PR.
11. Update `docs/progress.md` and `docs/HANDOFF.md` with the version id, the time and the smoke output.

## Rollback runbook

Rollback must restore **both** the routing and the deployment. Run the steps in order; each takes
about a minute.

- **R1 — routing (take the site off the domain):**
  1. Worker → Domains & Routes: remove both custom domains.
  2. Zone → Rules: disable the `www` redirect rule.
  3. Check: `curl -sI https://theweddingnest.in/` no longer returns the site.
  4. DNS: confirm the records recorded in step 5 are unchanged.
- **R2 — deployment:**
  1. Run `npx wrangler rollback 8c1ad416-d0eb-4c2d-8e1d-ec9e07e15517 --name the-wedding-nest --message "release rollback"`. Or use Dashboard → Deployments → that version → Deploy.
  2. Check: `npx wrangler deployments list --name the-wedding-nest` shows it at 100 %.
  3. Check: `node scripts/release-smoke.mjs https://the-wedding-nest.mazharkhan-it.workers.dev` reports the 7 pre-launch findings again (the expected pre-launch state).
- **R3 — build config:** delete `PUBLIC_SITE_RELEASED` from the build variables, so the next `main` build cannot republish. Optionally revert the #398 merge with a PR.

Routing-only rollback (R1) is enough for a domain or certificate problem. Content problems need R2
as well. **R2 restores the deployment but not the routing**, so remove the domains first if the
site must go dark.

Rollback rehearsal status: the commands are verified as syntax and the target version exists
(read-only `wrangler deployments list`). The rollback was not executed, because that would change
production traffic.

## Phase B — indexing (prepared, not enabled)

| | |
|---|---|
| Gates | Separate owner approval after Phase A is stable; Search Console ownership of the domain |
| Config | `wrangler.jsonc`: `workers_dev: false`, `preview_urls: false` (the build refuses indexing otherwise: `assertIndexableRelease`). Build: `PUBLIC_ALLOW_INDEXING=true` |
| Checks to run then | `release-smoke.mjs --indexing` passes. `robots.txt` allows `/` and lists the sitemap. No `x-robots-tag: noindex`. Every page canonical is on the apex. `sitemap-index.xml` lists only published routes. The `workers.dev` and preview URLs are gone (404) |
| Rollback | Remove `PUBLIC_ALLOW_INDEXING` and rebuild (`noindex` returns). Request removal in Search Console if needed |

## Phase C — automated enquiry intake (NO-GO)

| | |
|---|---|
| Gates | Owner gates M05, M06, M08, M10. A production D1 database created with the migration ledger rehearsed (staging 0006/0007 first, with a Time Travel bookmark). Turnstile production keys. Cloudflare Access for `/operator`. Email routing. Privacy notice updated for collection |
| Config | `ENQUIRIES_ENABLED=true` with D1 binding and secrets. Build: `PUBLIC_ENQUIRIES_ENABLED=true` and `PUBLIC_TURNSTILE_SITE_KEY` |
| Checks then | `planner-submit` specs against production config; workerd runtime suite; end-to-end staging submission; operator Access fail-closed |
| Rollback | `ENQUIRIES_ENABLED=false` (the API returns 503) plus a rebuild without `PUBLIC_ENQUIRIES_ENABLED` (contact-only planner returns). D1 recovery from the Time Travel bookmark |
