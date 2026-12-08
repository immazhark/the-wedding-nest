# Launch decisions — owner review required

The site remains a noindex design preview. Staging accepts fictional data only. These decisions
must be recorded before connecting the production domain or enabling real customer enquiries.

| Decision | Current position | Needed from the business |
| --- | --- | --- |
| Enquiry handling | D1 stores the enquiry and its outbox event; no notifications are sent. Owner selected WhatsApp +91 86867 73095 and email theweddingnest.events@gmail.com on 24 November 2026. | Confirm the operating handler/backup, routing between channels and provider/cost before activation. |
| Privacy contact | Owner approved theweddingnest.events@gmail.com on 24 November 2026 for access, correction and deletion requests. | Implement and review the full notice and authenticated handling process before live intake. |
| Retention | Owner approved 90 days after an enquiry is explicitly marked unsuccessful on 24 November 2026. No production cleanup is active. | Migration 0003 and dormant primitives implement the explicit unsuccessful clock. Review pending-delivery holds, operator authority and booked-client rules before activation. |
| Marketing | Optional consent is separate; no marketing delivery exists. | Confirm whether marketing is needed at launch. Default remains no marketing. |
| Public business details | Logo, Instagram, Facebook (facebook.com/twn.events), phone +91 99669 73113 and email theweddingnest.events@gmail.com were supplied by the owner on 18 November 2026 and are shown in the footer, planner fallback and Organization JSON-LD. Canonical domain is theweddingnest.in. twn.events was an earlier domain that the business no longer uses and does not own: never use it as a website or link target (the Instagram and Facebook handles are unaffected). WhatsApp (same number as the phone), address 12-2-1/D/68, Zeba Bagh, Asif Nagar, Hyderabad, Telangana 500028 and hours 9 am to 12 midnight (days unspecified) were supplied 18 November 2026 and are shown in the footer; address is also in Organization JSON-LD. | Owner confirmed open all days, 9 am to 12 midnight; 9966973113 is the registered business line (calls and WhatsApp Business) and 8686773095 is founder Mohammed Ather Khan's personal number, published at his direction. Still to confirm: service coverage, whether visitors may call in at the address, and any legal business name. |
| Photography and reviews | Authentic assets only; placeholders stay labelled. | Supply permission-cleared originals and approve specific quotes, names and likenesses. |
| Production launch | Domain, indexing and real enquiry intake remain off. | Review the release preview and give explicit approval for each launch gate. |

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

**Staging rate limiting: #64 (draft, conflicts with main as of 8 Dec 2026, do not merge).** Adds a Cloudflare rate-limit binding (30 calls/minute/IP) on the staging Worker only. Merging would trigger a staging deployment. Blocked because the binding's plan availability and price for this account are unverified: the entitlement read returned no matching record and the subscription read returned HTTP 403 (billing read not granted to the token). Needed from the owner, any one of: (a) check Cloudflare dashboard, Workers plan/pricing, for the Rate Limiting binding and report whether it is included or what it costs; (b) grant the API token read-only billing access so Claude can check; (c) decline it and rely on Turnstile plus server-side validation.

**Catering hero: #320 (draft).** Owner-approved frame TWN8A1416.JPG, ref TWN-REL-2026-T0066. Mobile and tablet are strong. On desktop the tall split hero panel shows the hall with the food near the bottom edge, and a full-bleed alternative was tried and rejected (the banner's printed text collides with the headline). Decide: accept as is and merge after reviewing the preview, or keep the previous hero on desktop only, or approve a hero-layout change (catering has about 10 bytes of startup CSS headroom, so it needs CSS trimming first).

**Fonts.** Startup fonts are 74,132 encoded bytes (home) against a 60,000 target, down from 178,916 after #331 and #333 (subsets, optical size pinned to 72 with owner approval; see qa/FONT-SUBSET.md). Closing the last gap needs an owner typography decision (startup italic, optical-size range) (M04).
