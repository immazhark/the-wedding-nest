# Outstanding actions (post-launch backlog; reconciled 28 Dec 2026)

This is the one register of open actions. Item numbers are stable; closed items are listed at the end.

| # | Item | Source | Gate |
|---|---|---|---|
| 1 | Home LCP: 2,167 ms median in the official Lighthouse run on production, 28 Dec; target 1,800 ms | #399 | Open; exception stays |
| 2 | Nikah (2.4 s) and trousseau (2.4 s) phone LCP in the lab, after #413, #414 and #416. The rest is photograph size; going further trades detail for speed | Page audit 28 Dec | Owner decision, optional |
| 3 | Compare catering menus line by line with the original brochures; apply spelling confirmations | [owner-feedback-matrix.md](owner-feedback-matrix.md) | Owner supplies files |
| 4 | Domains are attached in the dashboard (A6, 25 Dec); `wrangler.jsonc` has no `routes` yet. Move the custom domains into `wrangler.jsonc` (`routes` with `custom_domain: true`) so routing lives in the repository | [runbooks.md](runbooks.md) | Owner approval |
| 5 | Phase B — indexing | [runbooks.md](runbooks.md#phase-b--indexing-prepared-not-enabled) | Owner approval |
| 6 | Phase C — automated intake (production D1, Turnstile, Access, migrations 0006/0007 rehearsal) | [runbooks.md](runbooks.md#phase-c--automated-enquiry-intake-no-go) | Owner gates M05/M06/M08/M10 |
| 7 | Physical-device and real screen-reader pass (VoiceOver iOS, TalkBack Android) | [manual-checks.md](manual-checks.md) | Engineering, with a device |
| 8 | Valima team photographs (none exist yet). Non-bridal makeup is not pending: the owner decided on 11 Dec that it stays text-led permanently (`docs/decisions.md`) | `docs/qa/OWNER-FEEDBACK-CLOSURE-10-DEC.md` | Owner supplies media, optional |
| 11 | DMARC: no `_dmarc` record exists. Decide the policy before email delivery is planned. The DNS comparison itself is closed (below) | [manual-checks.md](manual-checks.md) | Owner decision, Phase C |
| 12 | HSTS: deferred by the owner on 28 Dec | [deployment.md](../deployment.md) | Deferred |
| 13 | Minor: `/404` returns 200 (the not-found page itself); unknown paths return 404 correctly. Cause: Cloudflare serves the file as a normal page. A fix means routing `/404` through the Worker; nothing links to it, so it waits until Phase B is planned | Acceptance 25 Dec, rechecked 28 Dec | Engineering, low |
| 15 | The report-only CSP header has no `report-to`, so WebKit ignores it and logs a notice. Decide with CSP enforcement (A07); do not add a reporting service without approval | [production-acceptance-2026-12-25.md](production-acceptance-2026-12-25.md) | Owner decision |
| 17 | Photography page: the opening crop cuts through the "THE WEDDING NEST" label in the photograph, so a fragment shows at the top left on phones and tablets. Already live. Image: `celebrations/film-stills/01-hands-bokeh.jpg`. [Comparison with a tighter crop](screenshots/2026-12-29-photography-crop-comparison.jpg) | Visual check 28 Dec | Owner: supply the photograph without the label, or approve a tighter crop |
| 18 | Real-time playback of the selected films has not been recorded as reviewed. Permission is recorded (owner, 8 and 11 Dec, `docs/decisions.md`) and every published film is silent | `docs/media-inventory.md` | Owner, in the phone check |

Closed 25 Dec: D1 mobile menu contrast (released in `aa54aed`); D2 managed robots.txt (resolved on the zone; the hardened smoke check passes).

Closed by #420 and #421: item 16, text at 200 % on phones ([before and after at 320 px](screenshots/2026-12-29-enlarged-text-320-before-after.jpg)).

Closed 28 Dec: item 11, the Resend DNS comparison (independent audit in the Resend account: domain verified, all four records match; public DNS rechecked the same day; no email sent, nothing changed); the earlier item 2, film posters (#406 released); item 14, D4 (413 HTTP 5xx on 24–25 Dec: 402 edge DNS errors and 11 expected refusals; no application failure); item 9, D3 (owner's Cloudflare rule; 88 acceptance tests passed on the apex, 0 failed); item 10, `menu-geometry` banner assumption (#403, `00822ff`).
