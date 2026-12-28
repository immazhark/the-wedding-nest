# Outstanding actions (post-launch backlog; reconciled 28 Dec 2026)

This is the one register of open actions. Item numbers are stable; closed items are listed at the end.

| # | Item | Source | Gate |
|---|---|---|---|
| 1 | Home LCP to ≤ 1.8 s (#399, due 3 Jan 2027). Preload tested and rejected (#405). Motion after load is in #407 (small gain). Next: preload one font instead of two; needs a design review | Issue #399 | Engineering |
| 2 | Four remaining film posters as AVIF/WebP: ready in #406, recovered from `4edb417` | #406 | Owner release approval |
| 3 | Compare catering menus line by line with the original brochures; apply spelling confirmations | [owner-feedback-matrix.md](owner-feedback-matrix.md) | Owner supplies files |
| 4 | Domains are attached in the dashboard (A6, 25 Dec); `wrangler.jsonc` has no `routes` yet. Move the custom domains into `wrangler.jsonc` (`routes` with `custom_domain: true`) so routing lives in the repository | [runbooks.md](runbooks.md) | Owner approval |
| 5 | Phase B — indexing | [runbooks.md](runbooks.md#phase-b--indexing-prepared-not-enabled) | Owner approval |
| 6 | Phase C — automated intake (production D1, Turnstile, Access, migrations 0006/0007 rehearsal) | [runbooks.md](runbooks.md#phase-c--automated-enquiry-intake-no-go) | Owner gates M05/M06/M08/M10 |
| 7 | Physical-device and real screen-reader pass (VoiceOver iOS, TalkBack Android) | [manual-checks.md](manual-checks.md) | Engineering, with a device |
| 8 | Non-bridal makeup and Valima team photographs (none exist yet) | `docs/qa/OWNER-FEEDBACK-CLOSURE-10-DEC.md` | Owner supplies media |
| 11 | Compare Resend DNS (`send` MX/SPF, `resend._domainkey`) with the Resend dashboard; no DMARC record | [manual-checks.md](manual-checks.md) | Owner |
| 12 | HSTS: deferred by the owner on 28 Dec | [deployment.md](../deployment.md) | Deferred |
| 13 | Minor: `/404` returns 200 (the not-found page itself); unknown paths return 404 correctly | Acceptance 25 Dec | Engineering, low |
| 14 | D4: 406 HTTP 5xx in 24 h, not attributed. Run the path/host/status/hour query | [manual-checks.md](manual-checks.md) | Owner (read access), then engineering |
| 15 | The report-only CSP header has no `report-to`, so WebKit ignores it and logs a notice. Decide with CSP enforcement (A07); do not add a reporting service without approval | [production-acceptance-2026-12-25.md](production-acceptance-2026-12-25.md) | Owner decision |

Closed 25 Dec: D1 mobile menu contrast (released in `aa54aed`); D2 managed robots.txt (resolved on the zone; the hardened smoke check passes).

Closed 28 Dec: item 9, D3 (owner's Cloudflare rule; 88 acceptance tests passed on the apex, 0 failed); item 10, `menu-geometry` banner assumption (#403, `00822ff`).
