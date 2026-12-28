# Release readiness — website-only publication, 21 Dec 2026

> **28 Dec 2026:** this file is the historical 20 Dec readiness report. Current state: [progress.md](../progress.md).

> **25 Dec 2026:** website-only publication is LIVE. Acceptance evidence, open defects and owner actions: [production-acceptance-2026-12-25.md](production-acceptance-2026-12-25.md).

> **24 Dec 2026 status:** #398, #397 and #400 are merged (main `c6023fc`). Checklist items 3 and 4 are done (performance exception approved, merges done). Remaining: items 1–2 (owner review, brochures), then 5–7 via [runbooks.md](runbooks.md) A3–A10. The sections below are the 20 Dec record; current versions and rollback target are in `docs/progress.md`.

Prepared 20 Dec 2026. Nothing in this package has been executed against production: no merge, no
domain, no DNS change, no indexing, no intake, no database change.

| Decision | Verdict | Why |
|---|---|---|
| Phase A — website-only publication | **Conditional GO** | Release candidate passes every automated gate; conditions are the owner's explicit approvals below and the performance exception (home LCP over 1.8 s) |
| Phase B — search indexing | **NO-GO** | Not approved; needs `workers_dev:false`, `preview_urls:false`, `PUBLIC_ALLOW_INDEXING=true` and a Search Console property ([runbooks](runbooks.md#phase-b--indexing-prepared-not-enabled)) |
| Phase C — automated enquiry intake | **NO-GO** | No production D1, secrets, Turnstile or Access; staging migrations 0006/0007 not applied; owner gates M05/M06/M08/M10 open |

## Evidence index

| # | Item | Where |
|---|---|---|
| 1 | Readiness report | this file |
| 2 | Owner-feedback reconciliation | [owner-feedback-matrix.md](owner-feedback-matrix.md) |
| 3 | Test and skip classification | [test-skip-classification.md](test-skip-classification.md) |
| 4 | Accessibility findings | [accessibility.md](accessibility.md) |
| 5 | Performance and exception request | [performance-exception.md](performance-exception.md) |
| 6 | Review URL and commit | below |
| 7 | Merge sequence | below |
| 8 | Publication runbook | [runbooks.md](runbooks.md#publication-runbook-phase-a) |
| 9 | Rollback runbook | [runbooks.md](runbooks.md#rollback-runbook) |
| 10 | Owner checklist | below |
| 11 | Post-launch backlog | [post-launch-backlog.md](post-launch-backlog.md) |
| — | Screenshots (desktop 1440 px, mobile Pixel 7), taken from the review URL after the final fixes | [screenshots/](screenshots/) |

## State reconciled (20 Dec 2026)

- `main` = `3db19d6` (#393). Branch protection: required check `verify`, no required reviews, admins not enforced, no rulesets. Open issues: 0. Open PRs: #397 (this docs branch), #398 (release candidate).
- Production Worker `the-wedding-nest`: version `8c1ad416-d0eb-4c2d-8e1d-ec9e07e15517` at 100 %. Asset comparison across 13 routes shows it serves `3db19d6`. No secrets, no D1 binding, `ENQUIRIES_ENABLED=false`, `x-robots-tag: noindex, nofollow`. Served on `*.workers.dev` only.
- Staging Worker: `33616ceb…` (the `50a7704` build). Staging D1 is unchanged by this session (ledger 0 rows; 0006 and 0007 not applied; Time Travel bookmark recorded in `docs/progress.md`).
- Domain `theweddingnest.in`: on Cloudflare nameservers. Public DNS on 20 Dec has **no** A, AAAA, MX, TXT or CNAME record at the apex, and nothing for `www`. There is no mail or verification record to preserve as of today. The owner should re-check the dashboard record list right before attaching the domain.

## Review URL and commit (item 6)

- **Review URL:** https://contact-only-the-wedding-nest.mazharkhan-it.workers.dev. This is a non-deployed version with 0 % of traffic (`87e73cf0-57ea-4eb1-ac07-95e180340fde`), built from #398 at `b725d34` with `PUBLIC_SITE_RELEASED=true`.
- #398 head is now `8597d24`. It adds tests only (release-build site gates) with no runtime change, so the review URL still shows exactly what would publish.
- `node scripts/release-smoke.mjs <url>` (added on #397, commit `125a441`):
  - **PASS** on the review URL; `POST /api/enquiry` returns 503.
  - **FAIL** on the current production preview, with 7 findings (preview wording, personal fields). This shows the check tells the two builds apart.

## CI evidence

| Run | Commit | Result |
|---|---|---|
| 50555022392 | #398 `b725d34` | all checks pass. Unit 627. e2e 498 passed / 46 skipped. workerd 347 / 135 skipped. Cross-browser 138 / 21 skipped |
| 50559314978 | #398 `8597d24` | see `docs/progress.md` for the final result |
| 50559060195 | #397 `125a441` | see `docs/progress.md` for the final result |
| Lighthouse 50555091130, 50555100866 | review version `87e73cf0` | home 96–97, LCP 2,627 / 2,559 ms, CLS 0. Planner 99, LCP 1,959 / 1,736 ms, CLS 0.009 / 0.000 |

## Merge sequence (item 7) — each step needs the owner's explicit approval

1. **#398 (release candidate)**, squash-merge after `verify` is green. Workers Builds then deploys `main` to production on `*.workers.dev` only. Because the build variable is not set yet, this build is still the design preview, which matches today's production.
2. **#397 (this evidence package and smoke script)**, squash-merge after `verify` is green. Docs, tests and CI only; no runtime change.
3. Then the [publication runbook](runbooks.md#publication-runbook-phase-a): set the build variable, rebuild, smoke test on `workers.dev`, attach the domain, smoke test on the domain.

The two PRs touch different files (#397: `docs/`, `scripts/release-smoke*`, a CI step and an npm script. #398: app, tests and the `build:release` CI steps). Both edit `package.json` scripts and `ci.yml`, in different lines. If the second merge conflicts, rebase it and re-run `verify`.

## Owner checklist (item 10), in order

1. Review the review URL on a phone and a desktop (home, planner through to WhatsApp, privacy, catering).
2. Confirm the catering spellings and supply the four original brochure files ([matrix](owner-feedback-matrix.md#what-is-needed-from-the-owner)). This does not block Phase A unless you want them corrected first.
3. Decide the [performance exception](performance-exception.md): accept for launch with the follow-up, or hold.
4. Approve merging #398, then #397.
5. Set `PUBLIC_SITE_RELEASED=true` in the Workers Builds variables (Cloudflare dashboard → Worker → Settings → Build → Variables). Confirm `PUBLIC_ENQUIRIES_ENABLED`, `PUBLIC_TURNSTILE_SITE_KEY` and `PUBLIC_ALLOW_INDEXING` are **not** set there.
6. Approve attaching `theweddingnest.in` and `www.theweddingnest.in` as Worker Custom Domains, plus the free `www` → apex redirect rule.
7. **Release decision:** "Publish the website-only release on theweddingnest.in: yes / no." Indexing and intake stay off whichever you choose.
