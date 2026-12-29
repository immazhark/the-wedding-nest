# Manual verification and owner decision register

**The one register of external settings and owner decisions, for ChatGPT, Codex and Claude Code** (owner policy, 29 Dec 2026). Verify once, record once, reuse until changed.

1. Read this before asking the owner for any dashboard check. Never ask again only because a session, audit or release is new.
2. Use authorized read-only tools before asking the owner.
3. Reverify only when the setting changes, evidence conflicts, an incident needs it, or the date in "Reverify" arrives.
4. When a setting or decision changes, edit its row here. Do not start another list. Work still to do lives in the [backlog](release/post-launch-backlog.md); release evidence lives in the pull request comments; the wording of past decisions lives in [decisions.md](decisions.md).
5. No passwords, keys, codes, private sign-in addresses or customer data. This repository is public.
6. A row records a fact or an approval already given. It never authorizes a merge, a deployment or a new change. Do not deploy only to update this file.

**Status:** **Verified** = read directly with a tool on that date. **Owner** = confirmed by the owner, not read by a tool. **Historical** = older evidence, not rechecked. **Pending** = to be done. **Unverified** = not known; do not assume.

## Settings

| Ref | Platform, environment | Setting and value | Status, date, evidence | Reverify when |
|---|---|---|---|---|
| CF-01 | Cloudflare Worker, production | `the-wedding-nest` version `b4d60e71-ec29-4d0a-bebf-62953f44af77` at 100 %, created 21:40 UTC 29 Dec: `e5434dc` (#425). **The oldest version allowed for a rollback** ([runbook](release/runbooks.md#rollback-runbook)). All 13 pages, all 8 script, style and font files and both home films are byte-identical to a clean build of that commit with the settings in CF-03 to CF-05. Once #426 is released, its release comment names the newer version | Verified 29 Dec, wrangler and HTTP | Each release (Claude Code) |
| CF-02 | Cloudflare Worker, production | `workers.dev` and preview addresses off (404), including those of the current and previous versions | Verified 29 Dec after the rebuild, HTTP; #422 | `wrangler.jsonc` or the dashboard setting changes |
| CF-03 | Cloudflare Builds, production | `PUBLIC_SITE_RELEASED=true` | Owner dashboard screenshot, 29 Dec 17:42 IST; effect verified 29 Dec (released planner, smoke PASS) | The setting changes, or the smoke check reports preview wording |
| CF-04 | Cloudflare Builds, production | `PUBLIC_ALLOW_INDEXING=true` | Setting: owner dashboard screenshots, 29 Dec 17:42 and 18:11 IST. Effect verified 29 Dec: `release-smoke.mjs --indexing` PASS; 12 of 12 sitemap pages are `index, follow`, self-canonical, with no noindex header; the 404 page stays noindex | The setting changes |
| CF-05 | Cloudflare Builds, production | `PUBLIC_AI_TRAINING=disallow` (blocks GPTBot, ClaudeBot, Google-Extended and CCBot) | Setting: owner dashboard screenshots, 29 Dec 17:42 and 18:11 IST. Effect verified 29 Dec: `robots.txt` blocks these four on every page and allows Googlebot, Bingbot, OAI-SearchBot, ChatGPT-User, Claude-SearchBot and Claude-User on 12 of 12 | The setting changes |
| CF-06 | Cloudflare zone | Custom domains: apex serves the site; `www` and `http` redirect with 301 | Verified 29 Dec, HTTP | DNS, domain or rule changes |
| CF-07 | Cloudflare zone | Always Use HTTPS on; TLS 1.2 and 1.3 accepted, 1.1 refused | Redirect verified 29 Dec; TLS versions verified 25 Dec | SSL/TLS settings change |
| CF-08 | Cloudflare zone | Automatic HTTPS Rewrites and Certificate Transparency monitoring on | Historical: Owner, Nov 2026 ([handover](full-project-handover.md)) | An incident involves them |
| CF-09 | Cloudflare zone | Certificate for apex and `www`, valid to 22 Feb 2027; Cloudflare renews it | Verified 25 Dec ([record](release/production-acceptance-2026-12-25.md)) | From 15 Feb 2027, by tool |
| CF-10 | Cloudflare zone | HSTS off | Verified 29 Dec, HTTP header; DEC-07 | Owner decides to enable it |
| CF-11 | Cloudflare zone | Rule "TWN - Disable Real User Monitoring" active for all requests | Rule: Owner, 28 Dec. Effect verified 29 Dec (no analytics script) | The script reappears |
| CF-12 | Cloudflare zone | Managed `robots.txt` off | Verified by its effect 29 Dec | Smoke check reports it |
| CF-13 | Cloudflare Worker, staging | `the-wedding-nest-staging`: 200, noindex, fictional data only, own D1 `twn-enquiries-staging`; four secrets present (names checked, not values); `/operator` behind Cloudflare Access. Version addresses: on until #426 is released, then off; the main staging address stays | Verified 29 Dec, wrangler and HTTP. Version addresses read 30 Dec: 9 of 10 served films with sound | Staging configuration changes |
| CF-14 | Cloudflare D1, production | No production enquiry database | Verified 29 Dec, wrangler | Phase C starts |
| CF-15 | Cloudflare D1, staging | Migration ledger empty; 0006 and 0007 not applied | Historical 20 Dec ([plan](staging-migration-reconciliation.md)) | Before any staging migration |
| CF-16 | Cloudflare analytics | 5xx errors of 24–25 Dec explained; no application failure | Owner reading and test evidence, 28 Dec | Any 530 on the apex or `www`, or a 5xx outside `/api/enquiry` |
| CF-17 | Cloudflare zone | The edge itself answers 403 to GPTBot, ClaudeBot and CCBot, and 200 to the six search and user crawlers in CF-05. The site has no such rule, so it is a Cloudflare setting; its name was not read. It agrees with DEC-10 | Verified by effect 29 Dec, with imitated crawler names; real crawlers may be treated differently | A search engine reports 403, or DEC-10 changes |
| DNS-01 | DNS | Nameservers `abdullah` and `isla.ns.cloudflare.com`; DNSSEC active | Verified 29 Dec, public DNS and registry | Nameservers or registrar change |
| DNS-02 | DNS, apex | One TXT record, `google-site-verification` (GSC-01). Keep it: removing it can end Search Console ownership. No MX or CAA record | Verified 29 Dec after GSC-01, public DNS | A record is added or removed |
| DNS-03 | DNS, email | Resend records: `send` MX and SPF, `resend._domainkey`, `rsend` CNAME | Match verified in Resend 28 Dec by an independent audit; the MX, SPF and CNAME values and the presence of DKIM rechecked 29 Dec | A DNS or Resend domain change |
| DNS-04 | DNS, email | No DMARC record | Verified 29 Dec, public DNS | Email delivery is planned (Phase C) |
| REG-01 | Spaceship | Registered 13 Nov 2026, expires 13 Nov 2029, transfer lock on | Verified 29 Dec, public registry | September 2029, or a transfer |
| REG-02 | Spaceship | Auto-renew on and two-step login on | **Owner**, 30 Dec 2026. Not read in the dashboard by a tool; do not ask for screenshots | The setting changes, or a security incident |
| RS-01 | Resend | Domain verified; receiving, open and click tracking off | Independent audit in the account, 28 Dec | A Resend change, or Phase C |
| RS-02 | Resend | Real inbox delivery. Two test runs (8 and 12 Dec) were never approved, and their GitHub environment now holds no key. No email was sent | **Pending**, Phase C; run state verified 29 Dec | Phase C starts |
| GH-01 | GitHub | Public repository. `main` requires CI `verify`; force push and deletion blocked; squash merge only; administrators can bypass | Verified 29 Dec, GitHub API | Repository settings change |
| GH-02 | GitHub | No repository Actions secrets; environment `twn-email-receipt` needs a reviewer | Verified 29 Dec, GitHub API | A secret or environment is added |
| GH-03 | GitHub | Built-in secret scanning and push protection off; the CI `secret-scan` job covers pull requests. Dependabot security updates on | Verified 29 Dec, GitHub API | Owner enables them (optional) |
| ACC-01 | Cloudflare, GitHub, Google accounts | Two-step login on, all three | **Owner**, 30 Dec 2026. Not read in the dashboard by a tool; do not ask for screenshots | The setting changes, or a security incident |
| GSC-01 | Google Search Console | Domain property `theweddingnest.in` established through Cloudflare DNS verification | **PASS.** Owner dashboard screenshot, 29 Dec 2026, 19:30 IST; shown as verified owner at 20:00 IST. TXT record verified separately the same day on two public resolvers (1.1.1.1 and 8.8.8.8) | Only if ownership is lost or the TXT record changes |
| GSC-02 | Google Search Console | Sitemap `https://theweddingnest.in/sitemap.xml` submitted and processed: 12 discovered pages, 0 discovered videos. The first status, "Couldn't fetch", cleared without intervention. **Discovered is not indexed**: see GSC-04 | **PASS.** Owner, Search Console, 29 Dec 2026, 19:37 IST. The live file was read separately the same day: 200, XML, 12 pages | Only on a sitemap error, or when the published pages change |
| GSC-03 | Google Search Console | A historical `http://www` sitemap entry of 4 May 2025, 10 discovered pages. Harmless: `http://www.theweddingnest.in/sitemap.xml` answers one 301 to the current sitemap (200). Removing the entry is safe but optional, and removes no page from Google. Keep the `www` and `http` redirects (CF-06) either way | Entry: Owner, 29 Dec. Redirect verified 29 Dec, HTTP; the four `http://www` pages tested also reach their apex page in one 301. The entry is older than the registration in REG-01; its origin is not known, but nobody except the owner has access now (GSC-05), so no action is needed | The redirects change |
| GSC-04 | Google Search Console | How many of the 12 pages Google has indexed | **Unverified.** GSC-02 proves discovery only, and CF-04 proves only that the pages allow indexing | When someone needs the number: the Page indexing report, once Google has filled it |
| GSC-05 | Google Search Console | Users and permissions: exactly one user, the owner, with verified owner permission. No unknown users and no unused ownership tokens. No action needed | **PASS.** Owner screenshot, 29 Dec 2026, 20:02 IST (closes backlog item 19) | Only after a change of ownership, permissions or verification token, or a security incident |
| GSC-06 | Google Search Console | Search generative AI: **Include**. This is a Google Search setting; the AI training block (CF-05, DEC-10) is separate and unchanged | Owner evidence, Search Console, 29 Dec 2026, 20:00 IST | The setting changes |
| GSC-07 | Google Search Console | `robots.txt` report not populated yet. The live file itself is verified (CF-05) | **Pending**, waiting for Google. Owner evidence, 29 Dec 2026, 20:00 IST | Allow Google processing time; then only if the report shows an error |
| GBP-01 | Google Business Profile | A listing exists, with genuine reviews | Historical: Owner, Nov 2026 ([reviews](customer-testimonials.md)). Do not create a second one | The listing changes |
| GBP-02 | Google Business Profile | Official website `https://theweddingnest.in/` submitted; not yet approved by Google. Updated business description submitted and visible in the profile editor (30 Dec); whether Google shows it to the public is not verified. Name The Wedding Nest, phone +91 99669 73113 and registered address PIN code 500028: the same as on the site. Primary category: Wedding service. Business hours: Monday to Sunday, 09:00 to 00:00, **PASS** (owner dashboard screenshot, 29 Dec 2026, 21:16 IST; the same as the site text and structured data). Business opening date: 20 November 2024, **PASS** (owner screenshot of the profile editor, 30 Dec 2026, 02:50 IST). It is not the domain registration date (REG-01) or the website launch date (DEC-02) | **Pending Google review** (website and description). Owner screenshots, 29 Dec 2026: website 19:51 IST, description 19:59 IST; name, category and phone **verified** from the same day's screenshots. Name, phone and PIN code on the live site verified 29 Dec, HTTP | Website and description: do not submit again; only after Google approves or rejects them. Name, category, phone, hours, opening date: only if they change |
| N/A-01 | Railway, Neon, Firebase, Backblaze | Not used: no reference in this repository | Verified 29 Dec, repository search | One is adopted |

## Owner acceptance

| Ref | What was accepted | Status, date, evidence | Reverify when |
|---|---|---|---|
| ACC-UI-01 | Live site on a phone. Device and steps not recorded | Owner, 29 Dec ([comment](https://github.com/immazhark/the-wedding-nest/pull/421#issuecomment-8180511261)) | A visual or layout change, for that part only |
| ACC-UI-02 | Footer, gallery and photograph viewer | Owner, 11 Dec | They change |
| ACC-UI-03 | Screen readers and film playback on physical phones: skip link and focus; mobile menu; gallery and photograph viewer; planner; contact links, including WhatsApp; wedding films with sound, full screen and complete playback. The films tested had sound; #425 removed the sound and did not change the controls. Not a full WCAG certification | **PASS**, 12 of 12, no defects. Owner, 29 Dec 2026: iPhone 14, Safari, VoiceOver 6 of 6; Pixel 7 Pro, Chrome, TalkBack 6 of 6 ([#423 comment](https://github.com/immazhark/the-wedding-nest/pull/423)). OS versions and the exact deployment were not recorded | Navigation, planner, viewer or film controls change |
| ACC-CT-01 | Catering: 4 menus, 32 categories, 90 entries, 5 add-ons and Sweet Endings match the original brochures | Owner, 29 Dec ([matrix](release/owner-feedback-matrix.md)) | Menu content changes |
| ACC-MD-01 | Published photographs and films: permission obtained | Owner, 8 and 11 Dec ([inventory](media-inventory.md)) | New media is added |
| ACC-BZ-01 | Phone numbers, email, address and hours on the site | Owner, 18 and 24 Nov (table below) | The business changes them |

## Decisions in force

| Ref | Decision and scope | Authorized | Depends on |
|---|---|---|---|
| DEC-01 | Search indexing for theweddingnest.in | Yes, 29 Dec; **on since 12:26 UTC, 29 Dec** | — |
| DEC-02 | Website-only launch | Yes, 24 Dec; live 25 Dec | — |
| DEC-03 | Home page speed exception (#399), no end date | Yes, 29 Dec | — |
| DEC-04 | Seven catering spellings | Yes, 29 Dec; **released in #423, 29 Dec** | — |
| DEC-05 | Automated enquiries, production database, email delivery | **No** | Phase C gates |
| DEC-06 | Analytics, Real User Monitoring, paid services | **No** | — |
| DEC-07 | HSTS | Deferred, 28 Dec | — |
| DEC-08 | Any other merge to `main` (each one redeploys production) | **Separate approval every time** | — |
| DEC-09 | Fonts, photographs and design stay as approved; development freeze | Yes, 28 Dec | — |
| DEC-10 | AI training crawlers: **block** | Yes, 29 Dec | CF-05 |
| DEC-11 | The two home page films are published without sound. No replacement music. No rollback to a version with sound | Yes, 30 Dec; **released in #425, 29 Dec UTC** | CF-01 |
| DEC-12 | Older staging version addresses switched off; the repeated car photograph removed | Prepared on the owner's approval, 30 Dec. **Merge of #426: not yet** | DEC-08 |
| DEC-13 | GitHub repository private | **Preferred, not switched.** Needs the owner's final approval after the cost and protection findings in [backlog](release/post-launch-backlog.md) item 23 | Backlog 23 |

---

# Launch decisions — detailed record

Dated entries below are the record of each decision at that time; where they differ, the register above is current. The
decisions on real customer enquiries still apply.

| Decision | Current position | Needed from the business |
| --- | --- | --- |
| Website-only launch (24 Dec 2026) | Owner confirmed business consent, approved the temporary home-LCP performance exception (#399 stays open) and conditionally authorized website-only (Phase A) publication after acceptance. Indexing and automated intake stay disabled. | Done: published 25 Dec 2026 (A3–A10). Still needed: the decision to promote the site publicly. |
| Enquiry handling | D1 stores the enquiry and its outbox event; no notifications are sent. Owner selected WhatsApp +91 86867 73095 and email theweddingnest.events@gmail.com on 24 November 2026. | Confirm the operating handler/backup, routing between channels and provider/cost before activation. |
| Privacy contact | Owner approved theweddingnest.events@gmail.com on 24 November 2026 for access, correction and deletion requests. | Implement and review the full notice and authenticated handling process before live intake. |
| Retention | Owner approved 90 days after an enquiry is explicitly marked unsuccessful on 24 November 2026. No production cleanup is active. | Migration 0003 and dormant primitives implement the explicit unsuccessful clock. Review pending-delivery holds, operator authority and booked-client rules before activation. |
| Marketing | Optional consent is separate; no marketing delivery exists. | Confirm whether marketing is needed at launch. Default remains no marketing. |
| Public business details | Logo, Instagram, Facebook (facebook.com/twn.events), phone +91 99669 73113 and email theweddingnest.events@gmail.com were supplied by the owner on 18 November 2026 and are shown in the footer, planner fallback and Organization JSON-LD. Canonical domain is theweddingnest.in. twn.events was an earlier domain that the business no longer uses and does not own: never use it as a website or link target (the Instagram and Facebook handles are unaffected). WhatsApp (same number as the phone), address 12-2-1/D/68, Zeba Bagh, Asif Nagar, Hyderabad, Telangana 500028 and hours 9 am to 12 midnight (days unspecified) were supplied 18 November 2026 and are shown in the footer; address is also in Organization JSON-LD. | Owner confirmed open all days, 9 am to 12 midnight; 9966973113 is the registered business line (calls and WhatsApp Business) and 8686773095 is founder Mohammed Ather Khan's personal number, published at his direction. Still to confirm: service coverage, whether visitors may call in at the address, and any legal business name. |
| Photography and reviews | Authentic assets only; placeholders stay labelled. | Supply permission-cleared originals and approve specific quotes, names and likenesses. |
| Production launch | Domain live since 25 Dec 2026. Indexing and real enquiry intake remain off. | Explicit approval for each remaining gate (indexing, intake). |

Only the explicit owner decisions above are recorded; no booked-client retention, service claim
or unimplemented privacy promise is assumed. Implementation still needs production Turnstile,
abuse controls, notification delivery/retries, retention/deletion handling and a final release check.

## Pending owner decisions blocking held work (3 December 2026)

None of these block the current preview. They only matter when live enquiry submission is switched on.

**Held-notification resolution: #300 -> #302 -> #303 (merged 7 Dec 2026, dormant).** Code is on main and dormant (migration 0007 not applied, resolver flag off, no identities installed). It adds a way for an authorised person to mark a held enquiry notification as resolved without resending it. Needed from the owner:
1. The list of outcomes an operator may record (proposed in #300; it is not live policy).
2. Which named people may resolve (an allowlist set in Cloudflare configuration).
3. How a resolution interacts with the 90-day deletion clock, booked clients and the audit log.

After approval, Claude applies migration 0007 and sets `OPERATOR_HELD_RESOLUTION_ENABLED` and `OPERATOR_HELD_RESOLVERS`; neither happens without it.

**Staging rate limiting: #64 (closed 8 Dec 2026, M02 decided).** The owner approved relying on Turnstile, server-side validation, body limits and idempotency instead of a Worker rate-limit binding. The branch is kept for reference; nothing is pending.

**Production abuse control: open conflict, owner decision needed before live intake (V3-03, 12 Dec 2026).** M02 (above) covers staging only. The Worker entry (`src/worker/index.ts`) still returns `503 not_configured` for enabled production intake unless a callable `ENQUIRY_RATE_LIMITER` binding exists, so M02 as recorded would leave production intake permanently closed. The guard stays (fail closed; not weakened). Staging is exempt by exact origin. No binding or paid service is activated. Two compatible ways forward; the owner picks one at the live-intake gate:
1. Add the Workers Rate Limiting binding (GA; top-level `ratelimits` entry with `name: ENQUIRY_RATE_LIMITER`, a unique `namespace_id`, `period` 10 or 60 s). Cloudflare's binding page lists no separate charge, but plan entitlement and cost are UNVERIFIED here: confirm in the dashboard before enabling. Needs Wrangler 4.36 or later. Source: developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit.
2. Record an explicit owner decision to accept production without a binding (Turnstile, validation, body limits and idempotency only). That needs a reviewed code change to the guard and its tests; do not make it implicitly.

**Catering hero: #320 (merged 8 Dec 2026, owner approved M03).** The sharp full-table frame TWN8A1416.JPG (ref TWN-REL-2026-T0066) replaced the previous hero after the owner reviewed the preview comparison and said to merge. On desktop at 720 px high the table sits below the fold; a desktop crop that lifts it is an optional later refinement (catering startup CSS has very little headroom).

**Fonts.** Home startup fonts measure 51,504 encoded bytes against the 60,000 target (met, 8 Dec 2026, #335 accent-italic subset; see qa/FONT-SUBSET.md). Catering requests 80,240 bytes because its menu italics load the broad italic subset. M04 now only concerns any further typography change.

**CSP enforcement trial, 13 Dec 2026 (V3-08; lab only, nothing enforced live).** Built `dist` (local Windows, output outside OneDrive because OneDrive locks `dist` images with EBUSY), served it with the report-only policy enforced and `'unsafe-inline'` removed from `script-src`, and loaded all 13 pages at 1280 and 390 px, scrolling and opening the first gallery control (Chromium, Playwright). Result: 24 page loads showed exactly one violation class, `script-src-elem inline`; no image, media, font, connect, frame or style violations. `/operator/` (Turnstile-free shell) was clean. Cause: four inline scripts that Astro emits (one 57-byte `classList.add("js")` constant, three small module scripts for header, nav and gallery whose hashes change with every build). Smallest compatible policy: the current one with `script-src 'self' https://challenges.cloudflare.com` once those scripts are external or covered by build-generated `sha256-` hashes; `style-src 'unsafe-inline'` stays. Untested here: the interactive Turnstile challenge and production key, the submit build, video playback, the operator data views, Firefox and WebKit. Decision for the owner at M10: enforcement stays off until hash generation or script externalisation is built and re-measured in CI.
