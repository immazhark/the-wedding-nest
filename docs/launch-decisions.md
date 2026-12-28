# Launch decisions — owner review required

**Status, 28 Dec 2026:** the website-only release is live at https://theweddingnest.in, noindex, with
enquiry intake off. Staging accepts fictional data only. The current state is in
[progress.md](progress.md). Dated entries below are the record of each decision at that time; the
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
