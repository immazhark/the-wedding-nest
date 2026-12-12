# Owner review packet — 8 December 2026 (draft)

Prepared from the built site at `83bec87` and the repository records. It lists what is visible on the preview and what the owner must approve. Nothing here approves anything. Gate IDs follow the Part 1 prompt.

## M03 — catering hero (#320)

Compare the two preview hosts at desktop (1280 px) and mobile (390 px):

- Current main: `https://the-wedding-nest.mazharkhan-it.workers.dev/services/hyderabadi-wedding-catering/`
- #320 (approved frame TWN-REL-2026-T0066): `https://feat-catering-hero-1416-the-wedding-nest.mazharkhan-it.workers.dev/services/hyderabadi-wedding-catering/`

Observed 8 Dec 2026 (Chromium screenshots): main uses a shallow-focus biryani frame; on desktop the visible crop is the blurred hall with the food out of view. #320 is sharp and shows the whole table and the printed banner on mobile; on desktop the hall is sharp but the food sits below a 720 px fold. The #320 banner crops its own printed text at the left edge (partial words) and prints both phone numbers. Choose: accept #320; keep main on desktop only; or approve a desktop object-position change (catering startup CSS has about 10 bytes of headroom, so it needs trimming first). Claude's view: accept #320, consider a desktop crop that lifts the table into view.

## M05 — real-device test script (about 20 minutes per phone)

Devices: one mid-range Android with Chrome, one iPhone with Safari. Use the preview URL on mobile data or Wi-Fi.

1. Open `/`. Note whether the first screen appears within about 2 seconds and whether scrolling stays smooth for 10 seconds. Write down any stutter and where.
2. Tap Menu, open Services, open the catering page, go back. Back must return to the previous scroll position.
3. Rotate to landscape on the home page and the planner. Nothing may be clipped.
4. Open `/plan-your-event/`. Complete all five steps with fictional data; use Back and Refresh in the middle. Check the keyboard never hides the field you type in.
5. With VoiceOver (iPhone) or TalkBack (Android), move through the home hero, the menu and the planner's first step. Note any control with no spoken name.
6. Increase system text size to the largest setting and repeat step 4 for one step.
7. Android only: in desktop Chrome open `chrome://inspect`, connect the phone, run Lighthouse (mobile) on `/` and `/services/hyderabadi-wedding-catering/`, and save the JSON. This gives real-device LCP and Total Blocking Time (not INP).

Send the notes and Lighthouse files. Do not send customer data.

## M07 — media, claims and contacts to approve

Live service record: `src/content/services/hyderabadi-wedding-catering.json`, approval ref `TWN-PUB-2026-C0001`. Confirm every menu item, dish name and the four taglines, and that "four menus, each open to your own changes" is a commitment you will honour. No prices, availability or reviews are published.

Images visible on built routes (file stems from the build; map to M-IDs in `docs/media-inventory.md`):

- Home: chandelier ceiling; couple holding hands; garlanded car; gold runner place settings; groom in doorway; groom with flowers; hands bokeh; henna hands portrait; long banquet table; marigold and jasmine backdrop; mehndi hands gathering; qubool hai favour; saffron biryani plate; savoury bowl; signing with jasmine bracelet; stage wide; string-lights seating; tulle-wrapped basket; stage seating; white dessert glass. Plus films: door-catering, door-decor, door-film, door-transport, film-landscape, film-portrait and the kitchen loop.
- Catering page: biryani hall banner; biryani with menu stand; grilled chicken platter; haleem with cashew topping; rolls platter; saffron dessert with almonds; service team with banner; the pot-to-plate film.

For each image or film confirm: it is your own work or you hold the photographer's permission; any identifiable person (couple, groom, hands with henna, the service team) has agreed to public use; credit wording if any; no third-party brands, names or personal text are legible (the inventory flags brand labels in the trousseau basket and printed names on cone labels).

Home also presents Decor, Transport and other service "doors" with films. Confirm which of these services you actually offer today; unpublished services should not appear to be offered.

Contacts: footer and planner use +91 99669 73113 (business) and +91 86867 73095 (founder, published at the owner's direction per `src/lib/site/config.ts`); email theweddingnest.events@gmail.com; address Zeba Bagh, Asif Nagar, 500028; hours 9:00 am to midnight daily. Confirm each is current and that the founder number should stay public.

## M08 — fictional email receipt

Workflow `.github/workflows/email-receipt.yml` (manual). `mock` mode runs offline. `send` mode needs the protected environment `twn-email-receipt` with secret `TWN_RESEND_STAGING_API_KEY`, the approval phrase `SEND ONE FICTIONAL RECEIPT`, `domain_verified` ticked, a UUID `reference` and a millisecond UTC `created_at`. The owner enters the secret in GitHub directly. After one send, check the inbox, spam folder and message headers (SPF and DKIM pass). Provider acceptance is not inbox delivery, and this proves the provider path only, not Worker delivery.

## What is left, 12 December 2026 (owner actions only)

Footer and gallery are accepted (11 Dec). Resolver emails were supplied (not stored in this public repo). M06 periods are delegated and encoded as an inert check in `src/worker/retention-policy.ts`.

- **Apply migration 0007 and set the resolver variables.** Claude has no Cloudflare credentials on the working machine. Either run it yourself, or give Claude a scoped Cloudflare API token (D1 edit on the staging database only) and say which environment. Then set `OPERATOR_HELD_RESOLVERS` (your two emails, comma-separated) and `OPERATOR_HELD_RESOLUTION_ENABLED=true`.
- **M05, a real-device check.** On a mid-range Android phone with mobile data, open the staging home page, the catering page and one gallery page; scroll slowly and open two photographs. Note any stutter or delay, and run Lighthouse from Chrome on the phone if you can.
- **M06.** Confirm the recorded periods with your accountant when convenient (decisions.md, 11 Dec). No purge is active.
- **DMARC.** At your DNS provider, add a TXT record named `_dmarc.<sending domain>` with value `v=DMARC1; p=none; rua=mailto:<a mailbox you read>`. Start at `p=none`; tighten after a few weeks of reports.
- **M08.** Approve the fictional email receipt run (environment `twn-email-receipt`).
- **M10 and release.** Enforcing the CSP, attaching the production domain, enabling indexing and switching on live enquiries are each a separate owner decision. The report-only policy showed zero violations with the Turnstile test key; enforcement is a one-line change after a live-key check.
