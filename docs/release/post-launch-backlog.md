# Outstanding actions (post-launch backlog; reconciled 30 Dec 2026)

This is the one register of open actions. Item numbers are stable; closed items are listed at the end.

| # | Item | Source | Gate |
|---|---|---|---|
| 1 | Home LCP: 2,158 ms median on production, 29 Dec (run 52563134884, 4 of 5 runs valid; 2,212 ms earlier that day); target 1,800 ms | #399 | Exception extended by the owner 29 Dec |
| 2 | Nikah (2.4 s) and trousseau (2.4 s) phone LCP in the lab, after #413, #414 and #416. The rest is photograph size; going further trades detail for speed | Page audit 28 Dec | Owner decision, optional |
| 4 | Domains are attached in the dashboard (A6, 25 Dec); `wrangler.jsonc` has no `routes` yet. Move the custom domains into `wrangler.jsonc` (`routes` with `custom_domain: true`) so routing lives in the repository | [runbooks.md](runbooks.md) | Owner approval |
| 6 | Phase C — automated intake (production D1, Turnstile, Access, migrations 0006/0007 rehearsal) | [runbooks.md](runbooks.md#phase-c--automated-enquiry-intake-no-go) | Owner gates M05/M06/M08/M10 |
| 8 | Valima team photographs (none exist yet). Non-bridal makeup is not pending: the owner decided on 11 Dec that it stays text-led permanently (`docs/decisions.md`) | `docs/qa/OWNER-FEEDBACK-CLOSURE-10-DEC.md` | Owner supplies media, optional |
| 11 | DMARC: no `_dmarc` record exists. Decide the policy before email delivery is planned. The DNS comparison itself is closed (below) | [manual-checks.md](manual-checks.md) | Owner decision, Phase C |
| 12 | HSTS: deferred by the owner on 28 Dec | [deployment.md](../deployment.md) | Deferred |
| 13 | Minor: `/404` returns 200 (the not-found page itself); unknown paths return 404 correctly. Cause: Cloudflare serves the file as a normal page. A fix means routing `/404` through the Worker; nothing links to it, so it waits until Phase B is planned | Acceptance 25 Dec, rechecked 29 Dec | Engineering, low |
| 15 | The report-only CSP header has no `report-to`, so WebKit ignores it and logs a notice. Decide with CSP enforcement (A07); do not add a reporting service without approval | [production-acceptance-2026-12-25.md](production-acceptance-2026-12-25.md) | Owner decision |
| 20 | Google Business Profile: enter the opening date, 20 November 2024 (confirmed by the owner 30 Dec). The hours are verified | [register](../launch-decisions.md), GBP-02 | Owner, once |
| 21 | The cars page shows one photograph twice: `decorated-car/01-garlanded-car.jpg` and `wedding-cars/02-sedan-orange-flowers.jpg` are the same picture. Fix: remove one line in `src/lib/services/photos.ts`; the home page card keeps the first file | Audit 29 Dec | Owner decision (DEC-09) |
| 22 | The two home page films become silent (#425): the audio track is removed from both files, the picture is unchanged | [media-inventory.md](../media-inventory.md), DEC-11 | Owner approval to merge |
| 23 | Earlier copies of the two films with sound: the Git history of this repository, and older staging versions while staging preview addresses are on. A rollback to `c9424b74` or older also brings the sound back | Audit 30 Dec | Owner decision |

Closed 30 Dec, confirmed by the owner: auto-renew at the registrar (REG-02), and two-step login on Spaceship, Cloudflare, GitHub and Google (REG-02, ACC-01).

Closed 29 Dec, evening: item 3, the seven catering spellings (released in #423); items 7 and 18, screen readers and full film playback on an iPhone 14 and a Pixel 7 Pro (12 of 12, ACC-UI-03).

Closed 25 Dec: D1 mobile menu contrast (released in `aa54aed`); D2 managed robots.txt (resolved on the zone; the hardened smoke check passes).

Closed 29 Dec: item 5, Phase B (indexing on and verified; Search Console property and sitemap done, GSC-01 and GSC-02; actual indexing by Google is GSC-04); item 19, Search Console users and permissions (one verified owner, no unknown users or unused tokens, GSC-05); item 17, the label in the photography photograph (owner approved the tighter crop; it also clears the same label from the home page card).

Closed by #420 and #421: item 16, text at 200 % on phones ([before and after at 320 px](screenshots/2026-12-29-enlarged-text-320-before-after.jpg)).

Closed 28 Dec: item 11, the Resend DNS comparison (independent audit in the Resend account: domain verified, all four records match; public DNS rechecked the same day; no email sent, nothing changed); the earlier item 2, film posters (#406 released); item 14, D4 (413 HTTP 5xx on 24–25 Dec: 402 edge DNS errors and 11 expected refusals; no application failure); item 9, D3 (owner's Cloudflare rule; 88 acceptance tests passed on the apex, 0 failed); item 10, `menu-geometry` banner assumption (#403, `00822ff`).
