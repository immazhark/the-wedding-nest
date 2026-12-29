# Outstanding actions (post-launch backlog; reconciled 28 Dec 2026)

This is the one register of open actions. Item numbers are stable; closed items are listed at the end.

| # | Item | Source | Gate |
|---|---|---|---|
| 1 | Home LCP: 2,212 ms median on production, 29 Dec; target 1,800 ms | #399 | Exception extended by the owner 29 Dec |
| 2 | Nikah (2.4 s) and trousseau (2.4 s) phone LCP in the lab, after #413, #414 and #416. The rest is photograph size; going further trades detail for speed | Page audit 28 Dec | Owner decision, optional |
| 3 | Release the seven approved catering spelling corrections, together with any screen-reader fixes (item 7). The brochure comparison is closed (29 Dec) | [owner-feedback-matrix.md](owner-feedback-matrix.md) | Owner approval to merge |
| 4 | Domains are attached in the dashboard (A6, 25 Dec); `wrangler.jsonc` has no `routes` yet. Move the custom domains into `wrangler.jsonc` (`routes` with `custom_domain: true`) so routing lives in the repository | [runbooks.md](runbooks.md) | Owner approval |
| 6 | Phase C — automated intake (production D1, Turnstile, Access, migrations 0006/0007 rehearsal) | [runbooks.md](runbooks.md#phase-c--automated-enquiry-intake-no-go) | Owner gates M05/M06/M08/M10 |
| 7 | Screen-reader pass (VoiceOver iOS, TalkBack Android). The owner accepted the site on a phone on 29 Dec; device and steps were not recorded | [manual-checks.md](manual-checks.md) | Owner, with a device |
| 8 | Valima team photographs (none exist yet). Non-bridal makeup is not pending: the owner decided on 11 Dec that it stays text-led permanently (`docs/decisions.md`) | `docs/qa/OWNER-FEEDBACK-CLOSURE-10-DEC.md` | Owner supplies media, optional |
| 11 | DMARC: no `_dmarc` record exists. Decide the policy before email delivery is planned. The DNS comparison itself is closed (below) | [manual-checks.md](manual-checks.md) | Owner decision, Phase C |
| 12 | HSTS: deferred by the owner on 28 Dec | [deployment.md](../deployment.md) | Deferred |
| 13 | Minor: `/404` returns 200 (the not-found page itself); unknown paths return 404 correctly. Cause: Cloudflare serves the file as a normal page. A fix means routing `/404` through the Worker; nothing links to it, so it waits until Phase B is planned | Acceptance 25 Dec, rechecked 28 Dec | Engineering, low |
| 15 | The report-only CSP header has no `report-to`, so WebKit ignores it and logs a notice. Decide with CSP enforcement (A07); do not add a reporting service without approval | [production-acceptance-2026-12-25.md](production-acceptance-2026-12-25.md) | Owner decision |
| 18 | Real-time playback of the selected films has not been recorded as reviewed. Permission is recorded (owner, 8 and 11 Dec, `docs/decisions.md`) and every published film is silent | `docs/media-inventory.md` | Owner, in the phone check |
| 19 | Search Console lists a sitemap submitted on 4 May 2025, before the domain registration of 13 Nov 2026 (REG-01). It may come from an earlier holder of the domain. Look once at Search Console → Settings → Users and permissions: every owner listed should be yours | [register](../launch-decisions.md), GSC-03 and GSC-05 | Owner, once |
| 20 | Google Business Profile: confirm the opening date (not configured) and check that the full business hours match the site | [register](../launch-decisions.md), GBP-02 | Owner, once |

Closed 25 Dec: D1 mobile menu contrast (released in `aa54aed`); D2 managed robots.txt (resolved on the zone; the hardened smoke check passes).

Closed 29 Dec: item 5, Phase B (indexing on and verified; Search Console property and sitemap done, GSC-01 and GSC-02; actual indexing by Google is GSC-04); item 17, the label in the photography photograph (owner approved the tighter crop; it also clears the same label from the home page card).

Closed by #420 and #421: item 16, text at 200 % on phones ([before and after at 320 px](screenshots/2026-12-29-enlarged-text-320-before-after.jpg)).

Closed 28 Dec: item 11, the Resend DNS comparison (independent audit in the Resend account: domain verified, all four records match; public DNS rechecked the same day; no email sent, nothing changed); the earlier item 2, film posters (#406 released); item 14, D4 (413 HTTP 5xx on 24–25 Dec: 402 edge DNS errors and 11 expected refusals; no application failure); item 9, D3 (owner's Cloudflare rule; 88 acceptance tests passed on the apex, 0 failed); item 10, `menu-geometry` banner assumption (#403, `00822ff`).
