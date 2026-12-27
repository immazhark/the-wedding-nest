# Outstanding actions (post-launch backlog; reconciled 28 Dec 2026)

This is the one register of open actions. Item numbers are stable; closed items are listed at the end.

| # | Item | Source | Gate |
|---|---|---|---|
| 1 | Home LCP to ≤ 1.8 s: defer ScrollTrigger and the home module until after the LCP paint; reduce hero style recalculation. Issue #399 still open, due 3 Jan 2027 | [performance-exception.md](performance-exception.md) | Engineering |
| 2 | Still open (25 Dec: all four JPG posters are still in `public/media/`). Move the four remaining posters (`catering-pot-to-plate`, `film-landscape`, `film-portrait`, `trousseau-packing`; 28–86 kB JPG in `public/media/`) through `astro:assets` for AVIF/WebP, the same way #396 did for the kitchen poster | Discarded WIP `4edb417` (`docs/LOST-WIP-4edb417.md`). Its tests `catering-constrained-network` and `film-focus` already exist on `main` | Engineering |
| 3 | Compare catering menus line by line with the original brochures; apply spelling confirmations | [owner-feedback-matrix.md](owner-feedback-matrix.md) | Owner supplies files |
| 4 | Domains are attached in the dashboard (A6, 25 Dec); `wrangler.jsonc` has no `routes` yet. Move the custom domains into `wrangler.jsonc` (`routes` with `custom_domain: true`) so routing lives in the repository | [runbooks.md](runbooks.md) | Owner approval |
| 5 | Phase B — indexing | [runbooks.md](runbooks.md#phase-b--indexing-prepared-not-enabled) | Owner approval |
| 6 | Phase C — automated intake (production D1, Turnstile, Access, migrations 0006/0007 rehearsal) | [runbooks.md](runbooks.md#phase-c--automated-enquiry-intake-no-go) | Owner gates M05/M06/M08/M10 |
| 7 | Physical-device and real screen-reader pass (VoiceOver iOS, TalkBack Android) | [accessibility.md](accessibility.md) | Engineering, with a device |
| 8 | Non-bridal makeup and Valima team photographs (none exist yet) | `docs/qa/OWNER-FEEDBACK-CLOSURE-10-DEC.md` | Owner supplies media |
| 9 | D3: turn off Cloudflare Web Analytics automatic injection with a Configuration Rule, Disable Real User Monitoring (beacon blocked by CSP; one console error per page; fails the console gates) | [production-acceptance-2026-12-25.md](production-acceptance-2026-12-25.md) | Owner (dashboard) |
| 11 | Compare Resend DNS (`send` MX/SPF, `resend._domainkey`) with the Resend dashboard; no DMARC record | [production-acceptance-2026-12-25.md](production-acceptance-2026-12-25.md) | Owner |
| 12 | HSTS: deferred by the owner on 28 Dec | [deployment.md](../deployment.md) | Deferred |
| 13 | Minor: `/404` returns 200 (the not-found page itself); unknown paths return 404 correctly | Acceptance 25 Dec | Engineering, low |
| 14 | D4: 406 HTTP 5xx in 24 h, not attributed. Run the path/host/status/hour query | [production-acceptance-2026-12-25.md](production-acceptance-2026-12-25.md) | Owner (read access), then engineering |

Closed 25 Dec: D1 mobile menu contrast (released in `aa54aed`); D2 managed robots.txt (resolved on the zone; the hardened smoke check passes).

Closed 28 Dec: item 10, `menu-geometry` banner assumption (#403, `00822ff`).
