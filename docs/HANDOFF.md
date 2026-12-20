# Current handoff

> **Latest (20 Dec 2026):** launch checkpoint for proposed 21 Dec. Main `3db19d6` (#393), exact-main CI 49770642169 green. Production version `8c1ad416…` serves `3db19d6` (PROVEN by asset-hash comparison with a local build); staging `33616ceb…` = `50a7704` build (content-equal to `3db19d6`). Production: no D1, no secrets, intake off, noindex. `theweddingnest.in` on Cloudflare nameservers with no A record (not attached). Staging D1 unchanged: ledger 0, schema 0001–0005, 0006/0007 absent; approval A/B pending. Lighthouse after #396 (run 50547461284): home LCP 2,501 ms, planner 1,846 ms; 1.8 s budget unmet. Website-only blocker (released build collected contact details, showed preview wording) fixed in #398 per owner-approved wording, plus invisible `.btn-solid` labels on the live preview; review URL https://contact-only-the-wedding-nest.mazharkhan-it.workers.dev (version `87e73cf0…` from `b725d34`, not deployed); #398 CI green; planner CLS 0.509 found and fixed (now 0.009/0.000). LCP is not caused by the Grand Entrance reveal (corrected); budget unmet, owner decision. Final readiness package in `docs/release/` (start at its README): Phase A conditional GO, indexing and intake NO-GO; release smoke script `scripts/release-smoke.mjs`; #398 head `8597d24` adds release-build site gates. Merges, domain and release only on explicit owner approval. See progress.md.
>
> **Earlier (16 Dec 2026):** owner authorized merging all open PRs; #396 (`50a7704`), #395, #394, #393 (`3db19d6`) merged; exact-main CI 49770642169 green.
>
> **Earlier (13 Dec 2026):** main `64266e8` (#390).
>
> **Earlier (11 Dec 2026):** main `c275e24`; #355, #354, #360 (service gallery), #361 (css-what advisories) and #362 (lightbox centring), #365 (meta description) and #366 (audit notes) merged; no other open PRs besides the docs update. The canonical state is the top of [progress.md](progress.md); the dated entries below are history and may be stale.

> Older checkpoints were removed on 12 Dec 2026 (repository cleanup); they remain in git history before the cleanup commit.
