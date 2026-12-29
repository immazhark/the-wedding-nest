# Publication phases and runbooks (updated 28 Dec 2026)

> **Phase A was completed on 25 Dec 2026.** Steps A0–A12 and the facts below are the record of that publication, not current instructions. Still current: the [rollback runbook](#rollback-runbook), Phase B and Phase C. Current versions are in [progress.md](../progress.md).

Read-only facts these steps rely on (rechecked 20 Dec 2026, after #398 and #397 merged):

- Cloudflare account ID `622f5e5653654f07ac689d7410a7f427`. Production Worker `the-wedding-nest` (top-level config, no `--env`). **Do not touch** `the-wedding-nest-staging`.
- `wrangler.jsonc` has no `routes`; `workers_dev` and `preview_urls` are both `true` (both `false` since Phase B, so steps that use a `workers.dev` address now use the apex); `ENQUIRIES_ENABLED` is `"false"`.
- Workers Builds deploys `main` to production (build `npm run build`, deploy `npx wrangler deploy`, per `docs/deployment.md`).
- Build-time `PUBLIC_*` variables are set in the Workers Builds settings. Wrangler cannot read them, so the owner checks them in the dashboard. **Corrected 25 Dec:** PR preview builds do **not** get `PUBLIC_SITE_RELEASED`. The PR #402 preview (`42565c4`) served the design-preview build: the smoke test found 7 preview-mode findings. To check a release candidate, build it with `PUBLIC_SITE_RELEASED=true` and upload it with `wrangler versions upload --preview-alias …` (0 % traffic).
- The site's canonical host is `https://theweddingnest.in/` (apex).
- Public DNS (1.1.1.1, rechecked 24 Dec): Cloudflare nameservers; **no** A, AAAA or CNAME record at the apex and nothing for `www`. That is why the apex does not load (browser `ERR_HTTP2_PROTOCOL_ERROR`); it is not an outage.
- Preview-URL aliases send `x-robots-tag: noindex` (Cloudflare's own header for preview URLs); the production host sends the build's `noindex, nofollow`. Both block indexing.

## Phase A — website-only (published 25 Dec 2026; historical record)

| | |
|---|---|
| Gates | Merges #398, #397, #400: **done**. Performance exception and business consent: **approved** (24 Dec). Still owner-only: domain attachment (A3–A8), final release decision |
| Build config | `PUBLIC_SITE_RELEASED=true`. `PUBLIC_ENQUIRIES_ENABLED`, `PUBLIC_TURNSTILE_SITE_KEY` and `PUBLIC_ALLOW_INDEXING` **unset** |
| Runtime config | `ENQUIRIES_ENABLED=false` (from `wrangler.jsonc`, unchanged). No secrets, no D1 |
| Acceptance | `node scripts/release-smoke.mjs https://theweddingnest.in` prints PASS. HTTPS is valid. `www` redirects to the apex with 301. `x-robots-tag: noindex` is still sent |
| Rollback | [Rollback runbook](#rollback-runbook) |

## Publication runbook (Phase A) — owner steps in the Cloudflare dashboard

About 45 minutes, mostly waiting for a build and the certificate. Claude runs every command step
(marked **Claude**) and reports the output. Stop at the first failed check and go to the rollback.

**A0 — sign in.** dash.cloudflare.com, account ID `622f5e5653654f07ac689d7410a7f427` (shown in
the URL after `dash.cloudflare.com/`). If another account is selected, switch accounts first.

**A1 — verify the current settings (read only).** Workers & Pages → `the-wedding-nest`:

- *Settings → Build*: Git repository `immazhark/the-wedding-nest`, production branch `main`, build
  command `npm run build`, deploy command `npx wrangler deploy`, root directory empty.
- *Settings → Build → Variables and secrets*: none of `PUBLIC_SITE_RELEASED`,
  `PUBLIC_ENQUIRIES_ENABLED`, `PUBLIC_TURNSTILE_SITE_KEY`, `PUBLIC_ALLOW_INDEXING` exists yet.
- *Settings → Variables and Secrets* (runtime): only `ENQUIRIES_ENABLED` = `false`. No secrets.
- *Bindings*: `ASSETS` only. No D1 database.
- *Settings → Domains & Routes*: only the `workers.dev` and Preview URLs entries. No custom domain.

**A2 — record the rollback version. Claude:** `npx wrangler deployments list --name the-wedding-nest`.
The version at 100 % at this moment is the primary rollback target: on 24 Dec this is
`4237914b-b342-4112-bfb9-23ba38342b79` (created 01:29:19Z on 20 Dec, 42 s after #400 merged: the
docs-only `c6023fc` design-preview build). Every docs merge redeploys, so re-read it here. Fallbacks:
`a1764a3f-9ed9-413c-a52c-7d94adeb21e8` (`e398280`, same code), then `8c1ad416-d0eb-4c2d-8e1d-ec9e07e15517` (16 Dec).

**A3 — set the one build variable.** *Settings → Build → Variables and secrets → Add*:
name `PUBLIC_SITE_RELEASED`, value `true`, type text (not a secret). Save. Do **not** add any
other variable. Then *Deployments* tab → *View build history* → latest `main` build → **Retry
build**. Wait until it shows *Success* (about 3–5 min).

**A4 — smoke on workers.dev. Claude:** `node scripts/release-smoke.mjs
https://the-wedding-nest.mazharkhan-it.workers.dev` must print `PASS`, and the new version must be
at 100 % in `wrangler deployments list`. If not: R2 and R3.

**A5 — record DNS.** Websites → `theweddingnest.in` → *DNS → Records*: screenshot the list. Any
record there (MX, TXT, anything else) must stay unchanged. If an A, AAAA or CNAME record already
exists for `theweddingnest.in` or `www`, stop and ask: the next step fails on a conflict and
nothing should be deleted without a decision.

**A6 — attach the domains.** Workers & Pages → `the-wedding-nest` → *Settings → Domains & Routes →
Add → Custom domain*: enter `theweddingnest.in`, *Add domain*. Repeat for
`www.theweddingnest.in`. Cloudflare creates the proxied DNS records and the edge certificate.
Wait until both show *Active* (usually a few minutes).

**A7 — force HTTPS.** `theweddingnest.in` → *SSL/TLS → Edge Certificates*: **Always Use HTTPS** =
On. Leave the other settings unchanged (a Worker custom domain has no origin server, so the SSL
mode does not apply).

**A8 — redirect `www` to the apex (free).** `theweddingnest.in` → *Rules → Overview → Create rule
→ Redirect Rule* (or the template "Redirect from WWW to root"):

- name `www to apex`; *if* custom filter: Hostname equals `www.theweddingnest.in`;
- *then* Dynamic, expression `concat("https://theweddingnest.in", http.request.uri.path)`,
  status code **301**, **Preserve query string** on. Deploy.

Redirect rules run before the Worker, so `www` never serves the site directly.

**A9 — verify HTTPS and host. Claude:**

- `curl -sI https://theweddingnest.in/` → `200`, valid certificate;
- `curl -sI http://theweddingnest.in/` → `301` to `https://theweddingnest.in/`;
- `curl -sI "https://www.theweddingnest.in/plan-your-event/?a=1"` → `301` to
  `https://theweddingnest.in/plan-your-event/?a=1`;
- `x-robots-tag: noindex, nofollow` present on all of them.

**A10 — production acceptance. Claude:** `node scripts/release-smoke.mjs https://theweddingnest.in`
prints `PASS` (routes, noindex, robots, CSP, contact links, contact-only planner, enquiry endpoint
refused, no preview wording). Then every published route returns 200 (`/`, `/plan-your-event/`,
`/privacy/`, each `/services/*/` page), and a phone check of the hero, the planner hand-off to
WhatsApp, and the `tel:` and `mailto:` links.

**A11 — confirm the domain survives a deploy.** After the next Workers Builds deploy, the domains are
still listed under Domains & Routes and A10 still passes. Wrangler leaves dashboard-added custom
domains alone when the config has no `routes`. Moving them into `wrangler.jsonc` is a separate,
approved PR.

**A12 — Claude:** update `docs/progress.md` and `docs/HANDOFF.md` with the version id, the time and
the smoke output.

## Rollback runbook

**Oldest version allowed: `b4d60e71-ec29-4d0a-bebf-62953f44af77` (#425, 29 Dec 2026).** Every older version publishes the home films with sound, and most are also noindex, so none is a routine rollback target. If no allowed version works, release a correction, or take the site off the domain with R1. An older version needs the owner's written approval.

**For a bad release, run R2 only**, with the previous version named in [progress.md](../progress.md), not older than the one above; keep the domains and `PUBLIC_SITE_RELEASED`. Check that `release-smoke.mjs https://theweddingnest.in` prints PASS, then revert the change on `main`, because the next merge deploys `main` again.

The full sequence below also takes the site off the domain. Rollback must then restore **both** the
routing and the deployment. Run the steps in order; each takes about a minute.

- **R1 — routing (take the site off the domain):**
  1. Worker → *Settings → Domains & Routes*: remove both custom domains.
  2. Zone → *Rules*: disable the `www to apex` rule.
  3. Check (Claude): `curl -sI https://theweddingnest.in/` no longer returns the site.
  4. DNS: confirm the records recorded in A5 are unchanged.
- **R2 — deployment (Claude, or Dashboard → Deployments → that version → Deploy):**
  1. `npx wrangler rollback <version> --name the-wedding-nest --message "release rollback"`,
     with the oldest allowed version above or a newer one.
  2. Check: `npx wrangler deployments list --name the-wedding-nest` shows it at 100 %.
  3. Check, if the domain is still attached:
     `node scripts/release-smoke.mjs https://theweddingnest.in --indexing` prints PASS.
- **R3 — build config:** delete `PUBLIC_SITE_RELEASED` from the build variables, so the next `main`
  build cannot republish.

Routing-only rollback (R1) is enough for a domain or certificate problem. Content problems need R2
as well. **R2 restores the deployment but not the routing**, so remove the domains first if the
site must go dark.

Rollback rehearsal status: the oldest allowed version exists and served production (30 Dec). The
rollback was not executed, because that would change production traffic.

## Phase B — indexing

| | |
|---|---|
| Gates | Owner approval: **given 29 Dec 2026**. Search Console ownership of the domain: **done 29 Dec 2026** (GSC-01 in the [register](../launch-decisions.md)) |
| Order | 1. Merge the config below (the site stays noindex). 2. Owner adds the build variable: Worker → *Settings → Build → Variables and secrets*, `PUBLIC_ALLOW_INDEXING` = `true`, text. 3. Retry the latest `main` build. 4. Run the checks. 5. Submit `https://theweddingnest.in/sitemap.xml` in Search Console (done 29 Dec 2026, GSC-02) |
| Config | `wrangler.jsonc`: `workers_dev: false`, `preview_urls: false` (the build refuses indexing otherwise: `assertIndexableRelease`). Build: `PUBLIC_ALLOW_INDEXING=true` |
| Checks to run then | `release-smoke.mjs --indexing` passes. `robots.txt` allows `/` and lists the sitemap. No `x-robots-tag: noindex`. Every page canonical is on the apex. `sitemap.xml` lists only published routes. The `workers.dev` and preview URLs are gone (404) |
| Rollback | For a bad release, `wrangler rollback` alone (it does not bring back the `workers.dev` address, so check on the apex). To stop indexing: remove `PUBLIC_ALLOW_INDEXING` and rebuild (`noindex` returns). Request removal in Search Console if needed |

## Phase C — automated enquiry intake (NO-GO)

| | |
|---|---|
| Gates | Owner gates M05, M06, M08, M10. A production D1 database created with the migration ledger rehearsed (staging 0006/0007 first, with a Time Travel bookmark). Turnstile production keys. Cloudflare Access for `/operator`. Email routing. Privacy notice updated for collection |
| Config | `ENQUIRIES_ENABLED=true` with D1 binding and secrets. Build: `PUBLIC_ENQUIRIES_ENABLED=true` and `PUBLIC_TURNSTILE_SITE_KEY` |
| Checks then | `planner-submit` specs against production config; workerd runtime suite; end-to-end staging submission; operator Access fail-closed |
| Rollback | `ENQUIRIES_ENABLED=false` (the API returns 503) plus a rebuild without `PUBLIC_ENQUIRIES_ENABLED` (contact-only planner returns). D1 recovery from the Time Travel bookmark |
