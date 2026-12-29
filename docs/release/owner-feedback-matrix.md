# Owner feedback — requirement to evidence (20 Dec 2026)

Checked on the release candidate (review URL, `b725d34`) unless stated. Earlier closure record:
`docs/qa/OWNER-FEEDBACK-CLOSURE-10-DEC.md`. Owner decisions: `docs/decisions.md` (11 Dec entries).

| Requirement | Status | Evidence |
|---|---|---|
| Occasion sequence: Engagement, Pre-wedding, Nikah, Valima, Post-wedding Festivities | **Met** | `OCCASIONS` in `src/lib/enquiry/schema.ts`; `tests/unit/owner-feedback-10-dec.test.ts`; rendered 01–05 in that order ([desktop](screenshots/desktop-home-occasions.jpg), [mobile](screenshots/mobile-home-occasions.jpg)). Mehendi sits under Pre-Wedding. Reception and Shaadi follow (owner decision, 10 Dec) |
| Gallery and lightbox | **Met; owner-accepted** | Owner visual acceptance recorded 11 Dec (`docs/decisions.md`). No change since |
| Sangeet removed | **Met** | No visible occurrence on any released page: `scripts/release-smoke.mjs` fails on visible "Sangeet" and passes on the review URL. A stale `?occasion=sangeet` is ignored (unit test). The only source mention is the internal media-category enum `src/lib/media/schema.ts`, which is never rendered |
| Footer arc | **Met; owner-accepted** | The empty nested-arch ornament was removed (TWN-05, #349). The footer redesign was accepted 11 Dec ([desktop](screenshots/desktop-footer.jpg), [mobile](screenshots/mobile-footer.jpg)) |
| Catering categories and dishes match the original brochures | **Met; checked against the brochures and approved by the owner 29 Dec** | 32 categories / 90 entries rebuilt from the owner's transcription (10 Dec), guarded by `tests/unit/catering-owner-transcription.test.ts`, `tests/unit/catering-menus-exact.test.ts` and `catering-menus-render.spec.ts`. On 29 Dec the owner reported a line-by-line comparison, made with ChatGPT, of the four original brochures against screenshots of the live page: 4 menus, 32 categories, 90 entries, 5 add-ons and Sweet Endings all match, with nothing missing, added or misplaced. The brochures are not in the repository, so engineering did not repeat it. Owner-approved spellings: Panko Chicken, Jouzi Halwa, Zafrani (biryani and cheese roll), Malai (rabdi and kebab). Kept: Mulayam Luqmi, Mulayam Naan. The spellings are live since #423, 29 Dec |
| Food photographs | **Met** | One photo per menu, matching its dishes: Deccani Delight (rolls platter), Nawabi Zaiqa (biryani; the owner chose on 11 Dec to keep it as is), Daawat-E-Khaas (grilled chicken), Shahi (saffron mutton biryani). Media refs TM0001–TM0013 confirmed by the owner 11 Dec |
| Contacts | **Met** | Home renders `tel:+919966973113`, `tel:+918686773095`, `mailto:theweddingnest.events@gmail.com` and `https://wa.me/919966973113` (smoke script checks all four). The planner's WhatsApp hand-off goes to the founder number (`ENQUIRY_CONTACT`). Decoded text: occasion, help type, style, date, guests, budget only, with no name, phone or notes (`planner-release.spec.ts`) |
| No personal data collected or submitted | **Met** | The released planner has no name, phone, email, consent or channel fields. Hand-off links carry choices only and the page makes no request (`planner-release.spec.ts`). `POST /api/enquiry` returns 503 on the review version. Production has `ENQUIRIES_ENABLED=false` and no D1 binding |
| Mobile layout | **Met** | No horizontal overflow on any released route at mobile width (`planner-release.spec.ts`, release gates). Mobile screenshots of every key page are in [screenshots/](screenshots/). Owner checks on an iPhone 14 and a Pixel 7 Pro passed on 29 Dec (ACC-UI-03) |
| Approved planner wording | **Met** | Heading, description, both buttons and the supporting line render verbatim ([mobile hand-off](screenshots/mobile-planner-handoff.jpg)) |

## Feedback of 28 Dec 2026

Implementation is #417 unless stated. The owner approved the design on 28 Dec ([#417 comment](https://github.com/immazhark/the-wedding-nest/pull/417)).

| Requirement | Implementation | Evidence |
|---|---|---|
| Every opening is complete on one screen, main button included | Done | `tests/e2e/opening-view.spec.ts`, six screen sizes; 78 of 78 audit conditions |
| Same distance under the header on every phone | Done | Same test, gap of 40 px or less |
| One breadcrumb design with the short service names; planner and privacy included | Done | Same test, 11 pages compared |
| Arrows centred, one style, pointing down for moves within the page | Done | Same test (centring); checked by eye (direction) |
| The phone menu never shows open while the page loads | Released, #418 | `tests/e2e/navigation-fallback.spec.ts`, passed on production 28 Dec |

## What is needed from the owner

1. **Arabian Champagne contents**, only if you want them listed. Nothing has been inferred.
