# Owner-feedback closure — 10 December 2026

Basis: the owner's review of 8 Dec and the closure directive of 10 Dec 2026. Service approval refs (`TWN-PUB-2026-D0001`–`D0007`) and the media release ref (`TWN-REL-2026-TM0001`–`TM0010`) record that directive and the owner's authorisation of the `TWNMedia` folder as their basis; the owner should confirm them.

Verification note: the local test runner and build failed on a Windows bundler resolution fault from mid-session, so verification is GitHub CI on the exact PR head.

| ID | Outcome | Evidence | Status |
|---|---|---|---|
| TWN-01 | Occasion order Engagement, Pre-Wedding, Nikah, Valima, Post-Wedding; Mehendi under Pre-Wedding | `src/lib/enquiry/schema.ts`, `tests/unit/owner-feedback-10-dec.test.ts`. Reception and Shaadi/Wedding kept after the five pending an owner decision | merged #349 |
| TWN-02 | Valima, Mehendi | Labels changed; ids `walima`/`mehndi-artist` kept as stable technical ids | merged #349 |
| TWN-03 | Sangeet removed | Occasion and service gates removed; stale `?occasion=sangeet` ignored (unit test) | merged #349 |
| TWN-04 | Enquiry form | "Something else" removed, labels synchronised, validation rejects retired ids | merged #349 |
| TWN-05 | Footer arch | Empty nested-arch ornament removed from the footer (other hero uses unchanged) | merged #349 |
| TWN-06 | Footer redesign | Invitation beside a concierge panel; `src/components/SiteFooter.astro` | PR #349 — subjective acceptance is the owner's |
| TWN-07 | Both numbers | +91 99669 73113 (business) and +91 86867 73095 (founder) as `tel:` links in the footer panel; WhatsApp stays on the business number | merged #349 |
| TWN-08 | Social icons | SVG Instagram, Facebook, WhatsApp with accessible labels, existing approved links only | merged #349 |
| TWN-09–12 | Catering data | 32 categories, 90 entries; independent test `tests/unit/catering-owner-transcription.test.ts` | merged #349 |
| TWN-13 | Menu presentation | One dish per line and independent headings (#346); jump bar present | on main |
| TWN-14 | Catering photographs | Shahi photo is the saffron biryani plate; no Harees photograph on Shahi | on main — images inspected by name only, owner to review visually |
| TWN-15–22 | Service pages | Seven pages with description and photographs, linked from the home doors and the planner | PRs #349, #350, #351 |
| TWN-18 | Seven photography offerings | All seven listed in `wedding-photography-videography.json` | PRs #349, #350, #351 |
| TWN-19 | Non-bridal makeup | Label, page and slug are non-bridal; no bridal makeup offer; henna photo removed from its door; no makeup photograph exists in `TWNMedia` | text-led page, MEDIA MISSING |
| TWN-21 | Invitations removed | Removed from the service list, doors, planner and tests | merged #349 |
| TWN-23 | Headline | "Nikah to Valima, and every day in between." | merged #349 |
| TWN-26 | Visual review | Owner review on staging | owner |

## Media register (new in this change)

| Service | Asset | Subject | Source | Approval | Status |
|---|---|---|---|---|---|
| Cars | `celebrations/wedding-cars/01,02,03,05,06` | Decorated wedding cars | TWNMedia/Cars | Owner-authorised, refs TM0001–TM0010; licence plates blurred | APPROVED AND AVAILABLE |
| Cars | `IMG-20251022-WA0022` | Car with a social-media watermark | TWNMedia/Cars | not used | UNSUITABLE |
| Hospitality | `catering/team-in-uniform/01,02` | The Wedding Nest service team in uniform | TWNMedia/TWN | refs TM0001–TM0010 | AVAILABLE — REVIEW REQUIRED (people are shown) |
| Venue / décor | `decor/hall-stage-white-gold/01–03` | Hall stage, ballroom, long table | TWNMedia/Mix | refs TM0001–TM0010 | APPROVED AND AVAILABLE |
| Makeup | none | Non-bridal makeup | none supplied | n/a | MISSING |
| Hospitality | Valima team photographs | Team at Ubaid Bhai's Valima | not identified in `TWNMedia` | n/a | MISSING |

## Final state (10 Dec 2026)

- Merged to `main` and deployed to staging: #349 (`fd1fafd`), #350 (`efec234`, in-page service overview with photographs), #351 (`58af79a`, Mehendi artist page, ref TWN-PUB-2026-D0008).
- Non-bridal makeup has a description and no photographs (none exist).
- Owner-only: makeup photographs, Valima team photographs, wording and reference confirmation (D0001–D0008, TM0001–TM0013), footer acceptance, gates M01–M14.

## Team photographs added (10 Dec 2026)

Three more photographs from `TWNMedia/TWN` (TWN-REL-2026-TM0011 to TM0013) were added to the Guest hospitality gallery: the owner beside the Catering Services banner (file 048A1309), the owner and a partner beside the banner and a laid table (048A1419), and the team lined up behind a logo shirt. The owner identified himself in the first two on 10 Dec 2026 and is named in their captions.

Dish names supplied by the owner on 10 Dec 2026 for photographs in `TWNMedia/TWN` (use where a caption needs them; not a display requirement): 048A1394 Lacha Paratha; 048A1399 Dahi ki Chatni (Raita), Green Salad and Mirchi ka Salan; 048A1402/1403 Matka Chicken; 048A1377/1378/1379/1400 Mutton Zafrani Biryani; 048A1363/1401 Mutton Haleem; 048A1364/1365 Russian Salad; 048A1366/1408 Mango Rabdi; 048A1367/1368 Cream Fruit Salad; 048A1373/1374 Tandoori Chicken; 048A1395/1396/1397 Mulayam Cheese Kabab and Corn Fish; 048A1392/1393 Veg Rolls and Panko Chicken Strips. None of these photographs is published yet.

## Owner decisions after staging review (10 Dec 2026)

- ~~Reception and Shaadi stay in the occasion list.~~ **Superseded 11 Dec 2026:** the owner confirmed the latest decision is removal of both (Nikah and Valima already cover them); PR #357.
- The Mehendi artist page wording (TWN-PUB-2026-D0008) is approved as written.

## Owner decision, 10 Dec 2026 (later): Shaadi and Reception removed

Shaadi / Wedding and Reception are removed from the occasion list: Nikah already means the wedding, and Valima is the reception. They no longer appear in the planner or on the home page, old `?occasion=shaadi` and `?occasion=reception` links are ignored, and the service gates that named them were updated. The photo folders named `shaadi` and `reception` are internal media categories and are unchanged. This replaces the earlier decision to keep them.
