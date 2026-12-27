# Current handoff

> **Latest (28 Dec 2026):** post-release audit done, production unchanged (`f7a596e1` = `aa54aed`). D3 confirmed as Cloudflare edge injection (owner: Configuration Rule, Disable Real User Monitoring). D4 (406 HTTP 5xx in 24 h) open: needs zone-analytics read access. Open PRs: #403 and the audit docs PR. Indexing and intake off. See release/post-release-audit-2026-12-28.md.
>
> **Earlier (25 Dec 2026, release):** #402 released: main `aa54aed`, production Worker `f7a596e1` at 100 %, exact-main CI 51683890522 green. Acceptance ACCEPTED (smoke PASS, mobile menu fixed at 14.84:1, 0 axe violations). D2 resolved. D3 (Cloudflare Web Analytics injection) still open with the owner. PR #403 (menu-geometry test, both build modes) open. Rollback target `2101cc8f`. Indexing and intake off. See progress.md.
>
> **Earlier (25 Dec 2026):** https://theweddingnest.in is LIVE (website-only) on Worker `2101cc8f` = `2ba39c3` content. A5–A8 accepted; evidence in release/production-acceptance-2026-12-25.md. PR #402 fixes invisible mobile menu links and hardens the robots.txt smoke check; it awaits owner release approval (merging to main deploys to production). Owner: turn off Cloudflare managed robots.txt and Web Analytics injection. Indexing and intake off. See progress.md.
>
> **Earlier (20 Dec 2026, final):** #398 (`14d31a5`) and #397 (`e398280`) merged. Production on workers.dev = `a1764a3f` (design preview, rollback target). Final release candidate `2763348c…` (0 % traffic) at https://release-e398280-the-wedding-nest.mazharkhan-it.workers.dev: release smoke PASS. Publication waits on the owner: performance exception (#399), Cloudflare steps A1–A8 in `docs/release/runbooks.md`, release decision. Indexing and intake stay off. See progress.md.
>
> **Earlier (16 Dec 2026):** owner authorized merging all open PRs; #396 (`50a7704`), #395, #394, #393 (`3db19d6`) merged; exact-main CI 49770642169 green.
>
> **Earlier (13 Dec 2026):** main `64266e8` (#390).
>
> **Earlier (11 Dec 2026):** main `c275e24`; #355, #354, #360 (service gallery), #361 (css-what advisories) and #362 (lightbox centring), #365 (meta description) and #366 (audit notes) merged; no other open PRs besides the docs update. The canonical state is the top of [progress.md](progress.md); the dated entries below are history and may be stale.

> Older checkpoints were removed on 12 Dec 2026 (repository cleanup); they remain in git history before the cleanup commit.
