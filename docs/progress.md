# Project progress — updated 12 December 2026

> **Handoff rule:** update this file (and the "Current state" line in HANDOFF.md) after every merge, owner decision or change of open work, so any new agent (Claude, ChatGPT, Codex) or auditor starts from the actual latest state. Record what is merged, open, held and unverified; never an unverified PASS.

## Current state — 12 December 2026

- **Reconciled 12 Dec (Master Directive v2 audit).** Verified: `main` `7e0408a` (#369), exact-main CI 48850689104 green (verify, editorial-fixtures, cross-browser-layout); no open PRs; #64 closed; #300/#302/#303 merged but dormant (migration 0007 not applied, resolver flags off). Staging workflow `staging.yml` used mutable `@v4` tags and persisted checkout credentials; now pinned by SHA with `persist-credentials: false` in every workflow, guarded by `tests/unit/workflow-pinning.test.ts` (SUP-01). Owner-accepted: footer and service gallery/lightbox; the "pending" wording below is superseded. Reception and Shaadi/Wedding were removed from the occasion list; the 10 Dec paragraph naming them is historical. Not verified here: deployed staging SHA, real devices, field CWV, provider settings.
- The 11 Dec block below is dated history; where it says `main` `c275e24`, open PRs, or acceptance "pending", this block supersedes it.

- 11 Dec: owner approved the footer and the service gallery/lightbox on staging (visual acceptance closed).

- `main` `c275e24` after #365 (default meta description shortened to 149 characters) and #366 (docs), on top of `82c1469` after #355 footer social handles, #354 team photographs TM0011-TM0013, #360 service gallery and lightbox, #361 dependency overrides and #362 lightbox centring (all squash-merged under the standing authorisation, each on exact-head `verify`, `editorial-fixtures` and `cross-browser-layout` success; combined main `28c0049` passed all three).
- Service gallery (owner feedback 11 Dec): the "cropped background" was a CSS collision. The gallery grid shared the class `gallery` with the home page section, so the home emerald gradient painted a second panel inside the garnet section; the grid no longer uses that class and a test asserts it has no background. The arch on the section is also removed. The enlarged photograph now fits one screen: its height is capped by the viewport (a percentage inside `min()` was ignored when the container height was unresolved), the dialog cannot scroll, the photograph is centred with flexbox, and the caption is clamped to three lines. New editorial tests: every photograph fits the viewport with no scroll at 390x700 and 1280x720, is centred, and the grid paints no background. Startup CSS on the catering page was 61,422 B (budget 60,000) after the first version; trimmed until CI passed.
- Dependencies: `npm audit` reported 4 moderate advisories (css-what via astro > svgo > css-select; the 8 Dec "0 vulnerabilities" was stale). Overrides `css-what` 8.1.0 and `css-select` 7.0.0 give 0 vulnerabilities locally; build and e2e verified by CI.
- Staging (`the-wedding-nest-staging.mazharkhan-it.workers.dev`): answers 200 to an unauthenticated request, sends `noindex, nofollow`; public pages are not behind an Access challenge, but `/operator/` redirects to a Cloudflare Access login (path-scoped Access), so confirm whether the public staging pages should also sit behind Access (owner). Security headers checked 11 Dec: nosniff, strict referrer policy, restrictive permissions policy, `frame-ancestors 'none'`, noindex, report-only wide CSP (enforcement stays gated by M10); `/api/enquiries` returns 404 with live submission off; `.git` and `.env` return 404. Screenshots taken with Playwright on 11 Dec found the two gallery defects above. Deployed SHA after #362 not yet read back.
- Mobile lab, 11 Dec, staging after #362 (Lighthouse default mobile, headless Chromium, simulated throttling, live Cloudflare delivery, one run each; not field data and not comparable with the 8 Dec local-server runs): home 76 / LCP 1.6 s / TBT 1,010 ms / CLS 0; catering 85 / 1.6 s / 590 ms / 0; guest hospitality 79 / 1.5 s / 950 ms / 0. LCP (1.8 s) and CLS (0.02) budgets met in these runs; TBT budget (150 ms) still not met, so M05 real-device data is still needed. A first home run failed with NO_NAVSTART and was repeated. Axe (WCAG 2.2 A/AA tags) on home, catering and hospitality at 1280 and 390 px, and with the lightbox open: no violations; automated only, not a conformance claim.
- TBT diagnosis, 11 Dec (staging, Lighthouse mobile plus a 4x-throttled CPU profile of the home load): on the home page one task in the home script chunk runs about 924 ms at about 1.7 s, plus about 190 ms in ScrollTrigger; JavaScript self time in the profile is small (the largest function about 224 ms), and main-thread work is mostly Style & Layout (1,481 ms) and "Other". Service pages run only about 66 ms of script yet show 590-950 ms TBT, so their cost is native layout, decode and paint, not scripts. This confirms the 8 Dec conclusion that the remaining TBT cannot be attributed further in the lab; no code change was made (content-visibility would risk ScrollTrigger positions on the home page). M05 real-device data is still required.
- SEO audit, 11 Dec (staging, 12 pages): every page has one h1, a matching canonical, Open Graph image and valid JSON-LD; images without alt text: none; unknown paths return 404. Staging serves no sitemap by design (indexing is off). Findings: the default meta description was 183 characters (fixed in #365, now 149, with a unit test); service page titles including the site suffix run 55-78 characters, and four exceed 70, which search results will truncate. The titles are owner-approved headings, so a separate shorter SEO title needs an owner decision.
- Catering photographs, 11 Dec (viewed the four menu-card images): Deccani Delight shows rolls and crumbed chicken strips (matches Veg Rolls and Chicken Strips); Nawabi Zaiqa shows biryani with meat; Daawat-E-Khaas shows grilled chicken (matches Chicken Tikka Kebab); Shahi Dastarkhwaan shows saffron mutton biryani (matches Zaffrani Mutton Biryani). The Haleem photograph is not used on any card. Owner decision needed: the Nawabi photograph (release T0029) includes a menu stand whose lower text, partly legible, appears to name a client family; consider cropping or replacing it. The original brochures are still not in the repository, so the menu text itself is checked only against the 10 Dec transcription.
- CI note, 11 Dec: the `cross-browser-layout` job on #366 was cancelled at the 25-minute limit while installing Firefox and WebKit (runner stall, not a test failure); the failed job was re-run and passed. Cancelled is not success: #366 merged only after the re-run passed.
- Open PRs: none besides this docs update. Owner visual acceptance of the footer and the service gallery is pending.
- Owner decisions 11 Dec (full text in decisions.md): public staging stays outside Access; Nawabi photograph stays; service titles unchanged (Claude's call); D0001-D0008 and TM0001-TM0013 confirmed; non-bridal makeup stays text-led permanently (private); footer and gallery visual acceptance pending the owner's own check. Still open and not executable by Claude: M05 real-device run, M06 periods for booked, held and pending-delivery records, operator identity and resolver allowlist (before migration 0007), DMARC DNS, M08 approval, M10 CSP enforcement at live intake, production domain, indexing and live enquiry submission. The owner-only checklist is at the end of [OWNER-REVIEW-PACKET](qa/OWNER-REVIEW-PACKET.md).
- Owner-gated and untouched: production domain, search indexing, live enquiry submission, business facts/media/claims, gates M01-M14, confirmation of approval refs D0001-D0008 and TM0001-TM0010.
- Local Windows test runner and build have been unreliable (bundler resolution fault); verification is GitHub CI on the exact head.

## Owner-feedback closure — 10 December 2026

Directive: owner review of 8 Dec plus the 10 Dec closure directive (TWN-01..28). PR #349 carries occasions (Engagement, Pre-Wedding incl. Mehendi, Nikah, Valima, Post-Wedding Festivities; Reception and Shaadi/Wedding kept pending an owner decision), Valima/Mehendi spellings, removal of Sangeet, "Something else" and Invitations & stationery, the Non-Bridal Makeup & Beauty label, the corrected headline, a redesigned footer (empty arch removed, both numbers, SVG social icons), seven service pages (décor, hospitality, venue coordination, photography and film, non-bridal makeup, cars, gifts) and ten TWNMedia photographs (licence plates blurred). Catering data (32 categories, 90 entries) was already exact; an independent transcription test now guards it. Matrix and media register: [OWNER-FEEDBACK-CLOSURE-10-DEC](qa/OWNER-FEEDBACK-CLOSURE-10-DEC.md).

Basis recorded for approvals: service refs `TWN-PUB-2026-D0001`-`D0007` and media refs `TWN-REL-2026-TM0001`-`TM0010` cite the owner's 10 Dec directive and TWNMedia authorisation; the owner should confirm them. The local Windows test runner and build failed on a bundler resolution fault from mid-session, so verification is GitHub CI on the exact head.

Owner-only: non-bridal makeup photographs (none supplied), team photographs from the Valima, confirmation of the approval references, decision on Reception and Shaadi/Wedding, subjective acceptance of the footer.

## Part 1 audit baseline and fixes — 8 December 2026

Baseline `afefaa1` (local): astro check 0 errors, 536 unit tests, build, `npm audit --omit=dev` 0 vulnerabilities; main CI 47880207230 green. Not run: Lighthouse, workerd, real devices, provider read-back.

Merged: #334 docs reconciliation (`b985b62`); #335 accent-italic subset (`bd6f7f4`): the saffron italic is kept (brand identity; a missing italic face is synthesised by browsers), a 6,108-byte subset of identical glyphs serves the four accent words, home startup fonts measured 74,132 -> 51,504 bytes (target 60,000 met; catering +6,108 because its menu italics also load the broad subset; see [FONT-SUBSET](qa/FONT-SUBSET.md)). #336 (`0737d69`): `<video poster>` removed from two loop films; in local Chromium the kitchen poster request moves from about 241 ms (during LCP) to about 875 ms; bytes unchanged; lab only.

Findings (source reads, 8 Dec): E09/E11 source side OK: default and preview `ENQUIRIES_ENABLED` false, no default D1, staging has its own D1 and origin, CI actions pinned by SHA with explicit permissions; provider read-back still UNVERIFIED. E07: the held-resolution API returns 404 unless enabled and the actor is allowlisted; POST needs same-origin, JSON, 1 KB cap, exactly four fields, and never retries an uncertain write. E04: unthrottled mobile LCP in local Chromium is 0.92 s home and 0.35 s catering with hero images 73 KB and 77 KB (under 90 KB); the throttled 2.4 s lab figure is main-thread bound, not network bound. E03: first-party scripts contain one layout read (`motion.ts` canvas resize, disposed after 4.5 s) and no forced-reflow pattern; the remaining cost is document layout and ScrollTrigger setup, not attributable further in the lab, so it needs real-device or field data (M05).

Competitive review: [COMPETITIVE-REVIEW](qa/COMPETITIVE-REVIEW.md) (#338). Agent Reach and REA are not installed: both upstreams are MIT and active, but REA setup edits global agent configuration and needs owner approval; nothing depends on it.

Evidence coverage 8 Dec (no category score is given: untested categories stay unscored). Inspected: source gates (E07, E09), CI pinning (E11), typecheck, 538 unit tests, build, npm audit, startup font requests, LCP element and image requests (Chromium, unthrottled), built HTML metadata/robots/canonical, public competitor pages (text only). Not inspected: Lighthouse and throttled traces on current main, workerd runtime and e2e on the final head (CI covers each PR), cross-browser and real-device behaviour, assistive technology, field CWV, provider settings, DNS/TLS/Access, staging HTTP checks, security tests beyond source reads, privacy and legal review, SEO beyond static output. Launch verdict: design preview READY; public display, indexing, live enquiries, notifications and deletion NOT READY (owner gates M01-M14 untouched). Open question for the owner (M07): the founder number +91 86867 73095 is public in the footer and structured data while EXECUTION.md says it has a distinct notification role.

Decisions and checks, 8 Dec (second pass): #64 closed on the owner-approved recommendation to rely on Turnstile, server-side validation, body limits and idempotency instead of a Worker rate-limit binding (branch kept; M02). CSP: with the submit build and Cloudflare's published Turnstile test site key, the real widget script and iframe rendered in Chromium under an enforced copy of the report-only policy with 0 violations. That is not proof for the production key or interactive challenges, and enforcement stays deferred to the live-intake gate (M10). The founder number is published at the owner's direction (`src/lib/site/config.ts`), so the earlier "distinct role" concern is dropped; only confirm it is still wanted (M07). Owner packet for M03, M05, M07 and M08: [OWNER-REVIEW-PACKET](qa/OWNER-REVIEW-PACKET.md).

Lighthouse re-measure, 8 Dec, main `cb22c70`: mobile (default 4x CPU and simulated 4G), local Windows Chromium, built `dist` served by `python -m http.server` (no compression), not field data. Home 59 / LCP 2.5 s / TBT 9.55 s (6 Dec: 59 / 2.4 / 9.8, unchanged). Planner 70 / 1.4 s / 2.45 s (6 Dec: 65 / 1.5 / 7.3). Catering three runs: 42 / 4.0 s / 2.83 s (first, cold), then 71 / 2.4 s / 1.43 s and 69 / 2.3 s / 2.32 s (6 Dec: 70 / 2.4 / 1.6): the first run is an outlier, no regression found. Accessibility and Best Practices 100 and SEO 69 (intentional noindex) on all three. Project budgets unmet: LCP target 1.8 s and TBT target 150 ms still exceeded on mobile lab; TBT remains the main gap and needs real-device data (M05). Competitive review now covers all nine named sites (Vedhika page content unknown).

M03 approved by the owner on 8 Dec; #320 was brought up to date by merge commit, passed `verify` on its exact head and was squash-merged as `1db7b6d`. Holds unchanged: #64 closed (M02 decided), #320 merged `1db7b6d` (M03 approved by owner), M04 now only concerns further typography changes. No release gate, migration, flag or provider setting was touched.

Status check, 8 Dec 12:47 UTC, main `a1e25ac` (CI 48020350822 green, no open PRs): every audit item Claude can do alone is merged or closed. Still open, all owner-gated: M08 send run 48015693952 is waiting for approval in environment `twn-email-receipt` (the 23 h event-age window ends about 07:00 UTC on 9 Dec, after which it needs a fresh dispatch); then check the inbox, spam folder and SPF/DKIM headers; the sending domain has no DMARC record (owner DNS). M05 real-device run (TBT/LCP budgets, E03/E04, cannot be measured further in the lab). M07 service claims, contacts and which service "doors" are actually offered. M06 retention for booked, held and pending-delivery enquiries and the audit log; held-resolution outcomes and resolver allowlist (before applying migration 0007). M10 enforcing CSP at live-intake time. Optional desktop catering crop (needs approval). Branch cleanup (owner approved 8 Dec): 21 remote branches deleted (3 more targets were already gone) whose tip equals, or is an ancestor of, the head of a merged PR, or is already in main. Kept, not merged: `codex/staging-limiter-draft` (#64, kept for reference), `codex/planner-consent-error-focus` (no PR, superseded), `claude/serene-maxwell-ywyjat` (4 commits after its last merged PR #8), and 9 branches of closed, unmerged PRs (#114, #120, #123, #126, #161, #227, #278, #309, #312). Launch gates (domain, indexing, live intake, notifications) untouched. launch-decisions.md updated for #64 and fonts.

## Merges and audit fixes — 7 December 2026

Main `9d02752`. Merged, each after green `verify`: #328/#329/#330 (docs), #300 migration 0007 + dormant resolution primitive, #302 default-off authenticated resolution API, #303 gated operator review UI (stack rebased and conflict-resolved against main storage-deadline changes), #331 startup font subsets. The resolution stack is dormant: the API returns 404 unless `OPERATOR_HELD_RESOLUTION_ENABLED=true` and the actor is in `OPERATOR_HELD_RESOLVERS`; migration 0007 is a file only (migrations are applied by hand through the Cloudflare API) and has not been applied anywhere. Owner action to activate: apply 0007, set both settings, review dispositions/lifecycle. #64 and #320 remain held.

Audit F-03 fixed: branch protection on `main` now requires `verify` (no required reviews, admins not enforced); reversible in repo settings. Font finding partly addressed: home startup fonts 178,916 -> 116,080 -> 74,132 bytes (opsz pinned to 72, owner approved) (see [FONT-SUBSET](qa/FONT-SUBSET.md)); the 60,000 target is still unmet and needs an owner typography decision (startup italic, optical-size range). Fontsource latin-ext/Vietnamese faces are no longer imported. F-01 enforcing CSP stays deferred to the live-intake gate. Stale branches awaiting owner deletion approval are unchanged; `perf/font-subset` remote deletion hit a GitHub 502 and may remain.

## Mobile main-thread A/B — 7 December 2026 (local lab, Chromium CDP, 390x844 @2x, 4x CPU, 6 s after load, 3 runs each; `dist` from `0928bfc`)

CDP `TaskDuration` (main-thread seconds) for home: JS disabled 2.9-3.7 s (layout 1.2-2.3 s, style 0.65-0.96 s); reduced-motion 2.3-2.8 s; normal 5.2-7.5 s (script only 0.35-0.88 s). Long-task excess: normal 2.0-3.1 s, reduced-motion 0.07-1.7 s. Blocking resources (task s, normal baseline 5.4-6.6): loop script+videos 4.3-5.3, home script 3.5-5.7, video files only 5.4-5.7, GSAP/ScrollTrigger 7.2-8.9 (higher, so the no-GSAP fallback is not cheaper).

**Reading:** the JS-free page already costs about 3 s of main thread at 4x (layout-dominated, ~480 elements), and the motion/media layer adds roughly 2-3 s, mostly not script execution. The loop-film path and the home script each account for an apparent ~1-2 s, but run-to-run noise is as large as that, so no single culprit is attributed. No code changed. Next: Chrome trace with the loop films blocked vs allowed on identical conditions, and find why the static page spends 1.2-2.3 s in layout. Lab only; not INP, not field data.

**Layout follow-up (7 Dec, reduced-motion home, same conditions, 3 runs):** forcing a system font, hiding img/video/canvas, removing filters/backdrop-filter/blend modes, or disabling CSS animation/transitions did not reduce layout time (about 0.9-1.4 s at 4x in every variant; one outlier run per variant up to 4.7 s). Fonts, media, filters and CSS animation are therefore ruled out as the layout cost; it is intrinsic to the document or scheduler noise. Further lab A/B is unlikely to be decisive: the next evidence should be real-device INP/field CWV, which needs owner devices or a deployed preview with RUM.


## Lab measurement — 6 December 2026 (local, not field data)

Main `0928bfc` built (noindex preview build), served statically on localhost, Lighthouse (latest at run time), headless Chromium on an 8-core Windows machine. Single runs unless stated; Accessibility 100 and Best Practices 100 on every page; SEO 69 everywhere is the intentional `noindex` preview, not a defect. Mobile = Lighthouse default 4x CPU slowdown.

| Page | Mobile perf / LCP / TBT | Desktop perf / LCP / TBT | CLS |
| --- | --- | --- | --- |
| Home | 59 / 2.4 s / 9.8 s | 95 / 0.8 s / 23 ms | 0.000 |
| Planner | 65 / 1.5 s / 7.3 s | 67 / 0.5 s / 1.4 s | 0.001 |
| Catering | 70 / 2.4 s / 1.6 s | 66 / 0.5 s / 1.2 s | 0.000 |

**Finding (P1 to investigate):** mobile main-thread blocking is large and highly variable. Three repeat home runs gave TBT 9.2 s, 2.3 s, 8.4 s. TBT is not INP; no interaction latency is measured. A CDP profile of the home page at 4x throttle showed 2.3 s of long-task time (tasks 1.25 s and 0.76 s) but only ~0.8 s of JavaScript self time (home inline script, GSAP, ScrollTrigger); most time is `(program)` (native decode/layout/paint/raster). So the cost is probably not script. Cause not identified: next step is a Chrome trace of decode/raster around the opening film and dust canvas, then a before/after on identical conditions. LCP is within the 2.5 s "good" line on mobile lab for home and catering (2.39 s and 2.43 s, marginal).

**Trace follow-up (home, mobile emulation, 4x CPU, 7 s after load, Chromium CDP trace):** style and layout dominate main-thread cost: `UpdateStyleAndLayout` about 2.6 s over 41 calls, `Layout` about 1.7 s over 19 layouts, `UpdateLayoutTree` about 0.9 s, text shaping about 0.7 s; scripted animation frames about 0.8 s over 205 frames. So the likely cost is repeated layout (reflow) during load and animation, not script execution or decoding. Culprit not yet attributed to a specific element or call; next step is a forced-reflow search (layout reads such as `getBoundingClientRect`/`offsetHeight` after style writes in the home script and ScrollTrigger setup) and a before/after on identical conditions. Single trace, lab only.

**Process observation:** `gh pr merge --auto` merged #325 and #326 immediately while `verify` was still pending, which means `main` has no required status checks configured (F-03 confirmed in effect). Docs-only so far, but code PRs must not use `--auto`; wait for green `verify` explicitly. Owner may want to require `verify` in branch protection (needs repo admin).

## Baseline audit — 6 December 2026

Read-only audit of main `1aebcb3` (report held by the owner outside the repo). Local at that SHA: `astro check` 0 errors, 515 unit tests pass, build passes, `npm audit --omit=dev` 0 vulnerabilities. Not run locally: e2e, workerd runtime, Lighthouse, real devices. Verdict NOT READY (content/rights, owner gates, font budget 178,916 vs 60,000, unverified a11y on devices and field CWV).

Merged since: #323 `.gitattributes` LF (`a1e8627`), #324 report-only CSP (`76d8ddb`; 0 violations in Chromium on normal and submit builds incl. planner and /operator, but the real Turnstile widget was not rendered). **Enforcing CSP is deferred to the live-intake gate**: verify the real Turnstile widget against it first. Existing coverage already handles indexable-release assertions (`indexing-release.test.ts`, `seo-files.test.ts`) and axe WCAG 2.2 AA (`tests/e2e/site.spec.ts`), so no new tests were added for those.

**Branch check (7 Dec):** `codex/planner-consent-error-focus` is superseded: main `src/scripts/planner.ts` already focuses the consent checkbox, sets `aria-invalid`/`aria-describedby`, clears them on change, and `tests/e2e/planner.spec.ts` already asserts all of it. Safe to delete with the other stale branches once the owner approves.

Unchanged holds: #300->#302->#303, #64, #320 (owner media review, conflicting). Eleven remote branches belong to closed/merged PRs and are deletion candidates pending owner approval; `codex/planner-consent-error-focus` has 2 unmerged commits and no PR, so check it first.


## Font evidence continuation — 3 December 2026

Reconciled main `91d9c2c` and successful combined-main CI 47064516272; #315 is already integrated and #320 remains a separate owner-review draft. Branch `test/above-fold-font-evidence` adds six local-static Chromium desktop/mobile diagnostics for home, planner and catering: visible text-node range intersections, declared styles, actual platform-font usage, startup font resource bytes and viewport screenshots. Platform glyph counts can include descendants/outside the viewport; this does not assign network bytes exclusively to above-fold text or certify CWV. Typography, assets, budgets and release flags are unchanged. Local 515 unit tests and format pass; Astro check has zero errors/warnings and one existing keyCode deprecation hint. Browser execution blocked by missing Chromium and browser-download HTTP 403; hosted acceptance required before merge. All #64/#300/#302/#303 holds remain.

## Current execution state — 3 December 2026 (catering hero, draft)

Draft PR: catering hero now uses owner-approved `TWN8A1416.JPG` (sharp full-table frame with the Wedding Nest banner), release ref `TWN-REL-2026-T0066`, owner-confirmed in session on 3 Dec 2026. New manifest `src/content/media/tranche-eight.json`; web asset 2400x1600 JPEG (380 KB) in `src/assets/events/catering/hero-table-banner/`; original untouched outside the repo. Split-hero encoder quality lowered 80 -> 56 so the selected hero stays inside the 90,000-byte D2 image budget (the sharper frame measured 109,712 B at 960w and 157,218 B at 1280w at quality 80; budget not changed). Known limitation: the desktop split hero panel is tall (about 747x1021 at 1280 wide), so `object-fit: cover` shows the top two-thirds of the landscape frame (hall and arches) above the fold with the food near the bottom edge; mobile and tablet show the full spread with the banner. Fixing desktop needs a hero-layout change that the catering page's ~10-byte startup CSS headroom does not currently allow. Not merged: media publication is owner-gated. The previous hero asset and manifest entry are unchanged. Frames `048A1417`-`1423` show people and need their own releases; `048A1415` is an uncropped-banner alternative.

## Current execution state — 3 December 2026 (latest)

See [handoff](HANDOFF.md). #315 (operator storage acknowledgement deadlines) merged as `b4a2f46` after exact-head CI 47043156120 on `9c0110b` (formatter-only correction to the prior failing head). #311, #313 and #314 are on main. Combined-main CI for `b4a2f46` (47044504032) succeeded; #316 docs reconciliation merged as `63ec19d`. Font budget still unmet (178,916 vs 60,000), no change made. #300/#302/#303 and #64 remain held. No release or operational gate altered.

## Current execution state — 2 December 2026

See [handoff](HANDOFF.md). #308 and #307 are integrated with successful combined-main CI. #305 merged as `bef898d` after exact-head CI 46822369551 and successful preview; current main acceptance is separate. #311 consolidates the operator acknowledgement correction and both regression sets at `a341eb1`; duplicate #312 closed. #300/#302/#303 and #64 remain held. No release or operational gate altered.

## Current execution state — 2 December 2026 (IST)

See the [current handoff](HANDOFF.md) for canonical exact-head, CI and preview evidence. Security remediation #308 has merged and combined-main CI 46810181529 passed with zero reported dependency vulnerabilities. #307 navigation safe-area fix has merged as `e68bcdf`, with combined-main acceptance pending at this checkpoint. #305 is synchronized at `8bbd32d` and requires fresh head acceptance. #300/#302/#303 and #64 retain explicit holds. The source changes authorize no release or operational activation.

Older current-state entries below are historical and must be reconciled against actual main and open PRs.

## Current execution state — 1 December 2026 (IST)

Main is `47db9c7` after #295's held-notification keyboard-focus fix. Exact-head CI 46612513690 and Cloudflare preview build passed; hosted report 435 expected / 47 skipped, zero unexpected/flaky. Independent source review completed. Combined-main CI 46654935169 subsequently passed all three jobs.

Active branch `feat/editorial-breadcrumbs` adds real-page navigation and matching BreadcrumbList data to existing service/story templates. Full local 493-unit suite, Astro check, formatting and both builds passed before the last CSS-only target refinement; hosted browser/visual acceptance pending after an image-background breadcrumb correction identified in the first editorial screenshots. Local Chromium binary is absent and its download is blocked (403), so local E2E is not a PASS. See the current [handoff](HANDOFF.md) for exact evidence/limitations and next action.

Only catering has a published service record; story/testimonial frameworks have no published records. Other service drafts and gallery variants already exist: preserve and refine them rather than rebuild. Notification sending and cleanup remain dormant; #64 stays held. No production/publication/privacy/notification gate changed.

Historical progress follows; older “latest” headings do not supersede this state.

## Phase 3 checkpoint — 30 November 2026 (latest)

- #263 unified Turnstile and dormant email stream deadlines merged as `d6f6e191a30f11f5330446597fdc5435bbbf36f9` after exact-head verification 46362869741, Cloudflare preview and review/mergeability reconciliation. Combined-main acceptance not inferred.
- New candidate: [loop-film constrained network policy](qa/LOOP-FILM-CONSTRAINED-NETWORKS.md). Isolated event harness 6/12 original, 12/12 candidate; exact source TypeScript compile and actual reduced Chromium fixture passed. Full hosted acceptance required. #64 remains held; constitution and all publication/privacy/production gates unchanged.


## Phase 3 checkpoint — 30 November 2026 (latest)

- #257 enquiry/outbox acknowledgement integrity merged as `5132d71a065a12409566ee12b524bcad785a1b06` after exact-head CI 46360071575, successful Cloudflare preview and clean reviews/mergeability. Combined-main acceptance not inferred.
- #259 exact formatter correction pushed as `3d12757`; #258 remains pending exact-head verification. #64 stays held.
- Independent candidate: [opening dust bitmap lifetime](qa/DUST-BITMAP-LIFETIME.md). Actual isolated Chromium mobile/desktop bitmap and lifecycle assertions 8/12 baseline, 12/12 candidate; full application verification pending. No measured memory or speed claim. Existing constitution, design and publication/privacy/production gates intact.

## Phase 3 checkpoint — 30 November 2026

- #255 retention preview count integrity merged as `762c00ced9e39220788f77008701cf6bf0afe081` after all three CI jobs in 46358454580 and successful exact-head Cloudflare preview evidence; no open review threads. Retention remains dormant.
- #256 verify stopped at formatting only; applied exact hosted correction `9d99bd19` (blob `02135df`), new run 46359597421 pending. No test assertions weakened.
- Independent new candidate: [enquiry batch acknowledgement integrity](qa/ENQUIRY-BATCH-ACKNOWLEDGEMENT.md). Isolated reconstructed control-flow harness 3/12 baseline, 12/12 candidate; permanent Worker regressions added, full hosted verification pending. No live data or gate change. #64 remains held.
- Constitution and stricter project design/performance/publication requirements unchanged. Combined-main acceptance and actual rendered/field performance verification remain outstanding.

## Forced-colors planner selection checkpoint — 28 November 2026

New phase `fix/planner-forced-colors`: restore visible native checkboxes/radios in forced-colors mode only, hide decorative marks there, and use the system Highlight focus outline. Normal editorial tiles and semantics remain unchanged. MDN forced-colors reference confirms the browser removes shadows and forces colors. Actual isolated Chromium fixture at 360×440: original 2/6, candidate 6/6 (visible native checkbox/radio, decorative marks hidden, keyboard toggle/exclusive selection); normal-color assertions passed for both. Inspected fixture screenshots: original selected/unselected marks visually identical, revised check/dot distinguishable. This is an isolated markup/CSS reproduction, not an Astro render or Windows device certification. Full-page Playwright regression added; hosted checks and actual site acceptance pending. No dependency, creative approval, submission or production gate change.

## Mobile overlay geometry checkpoint — 28 November 2026

#189 initial verify stopped at Prettier; applied exact formatter correction in `576b4f4`. #187 and #188 passed all four required checks at their current heads; integration depends on #186. New phase `fix/mobile-menu-geometry`: refresh fixed-menu top on resize and scroll only while open, preserving native close/focus handlers, styling and CSP-compatible CSSOM writes. Isolated real Chromium fixture at 700×650 then 320×650 reproduced an 18px header overlap (header bottom 142px, menu top 124px); candidate aligned both at 142px. Original 3/4, candidate 4/4 geometry/close checks. Full-page Playwright regression covers preview-notice reflow, restored width and Escape/unlock. Fixture is not a built Astro page; full hosted checks and physical-device/visual acceptance remain pending. No new dependencies, production or creative gate changes.

## Planner initialization fallback checkpoint — 28 November 2026

New isolated phase `fix/planner-initialization-fallback`: the global inline JS marker previously exposed the planner even when the module did not initialize, leaving a dead form and hiding the noscript contact fallback. Keep the existing approved Instagram/public phone fallback visible until the controller returns successfully; keep the interactive grid hidden and inert until then. Existing preview disclosure, no-JS contact path, submission/verification gates and controller logic remain unchanged. Real Chromium minimal DOM/CSS reproduction at 360×500: original 0/4, candidate 4/4 (fallback visible, form hidden/unfocusable, public phone available); simulated successful initialization revealed focusable form and hid fallback. This is a fixture, not a built Astro page or a privacy/security certification. Added full-page partial-module-failure and successful-init regressions. Hosted checks, actual layout/CLS and submission-enabled acceptance remain pending. No native submission bypass, publication, dependency or production gate change.

## Reduced-motion hero spacing checkpoint — 28 November 2026

#184 merged as `6e73d93` after all four exact-head checks passed; #185 retargeted to main without changing its tested source tree. Hosted formatter fixes applied to #186 and #187; #187 test probe typing corrected in `695892d`. New phase `fix/live-reduced-motion-spacing` restricts the existing 70vh desktop hero pin reserve to no-preference media, so toggling reduced motion no longer leaves an empty region after GSAP releases its pin. Real Chromium isolated CSS fixture (1280×600): original 4/5, candidate 5/5; 420px redundant spacing removed on preference change. Motion-on, resumed, mobile and failed-enhancement states retained. Before/after fixture screenshots inspected; not a built Astro page. Added full-page Playwright regression. Actual site render, hosted checks and performance measurements remain unverified. No new dependency or production/creative gate change.

## Finite opening motion checkpoint — 28 November 2026

#183 squash-merged as `778b31c` after all four exact-head checks passed and no unresolved reviews. #184 retargeted to main with non-force ancestry repair preserving its previously tested tree; refreshed checks required. New phase `perf/finite-opening-dust`: retain the existing gold-mote artwork, fade its optional canvas animation over the final 700ms of a 4.5-second lifetime, stop and release observers/listeners at expiry, avoid restart, skip reduced motion/Data Saver/2G and missing observer support, and derive particle movement from elapsed time. WCAG 2.2 SC 2.2.2 and MDN Page Visibility reviewed. Isolated extracted-function lifecycle tests: original 2/6, candidate 6/6; strict standalone TS passed. Local Chromium fixture drew visible particles, cleared them, and did not restart after preference toggles. Added full-page Playwright coverage; full hosted verification, application render and measured CWV remain pending. No new media, dependency, publication, production flag or major creative-direction change.

Hosted verify for #186 at `2b54aa4`: 280 passed, 38 skipped, two failed (desktop/mobile fallback scenario). The test blocked external `.js` requests, but Astro's inlined module still initialized the header (`data-menu-ready` present). Correct the failure injection to strip module script elements from the isolated test document while preserving the independent inline marker; require at least one removed module and preserve every existing assertion. Full hosted GREEN pending; do not merge either candidate until verified.

## Mobile navigation fallback checkpoint — 28 November 2026

#185's first hosted verify stopped at formatting; applied the exact hosted Prettier correction in `800c75e`, no assertions weakened. New isolated phase `fix/mobile-navigation-fallback` makes the mobile header overlay depend on its own successful initialization rather than the global inline JS marker. If the external module fails, primary links stay visible and the tall fallback header stays in document flow. Existing enhanced layout, artwork, navigation and keyboard handlers are retained. An isolated Chromium CSS/markup reproduction at 360×500 failed all three original fallback checks and passed all three with the revised gating; closed/open enhanced CSS states passed. This was not a built Astro page. Added a full-page Playwright regression that blocks external JS and verifies the inline marker, visible links, hidden dead toggle, static fallback and native anchor navigation. Full hosted verification, actual site render, CLS and physical-device measurements remain pending. No production gate changed.

## Latest checkpoint — 28 November 2026, public intent prefetch

#182 squash-merged as `781560d` after all four exact-head checks passed and no unresolved reviews. #183 retargeted to main and ancestry repaired by a non-force merge preserving its previously tested tree; refreshed checks remain required. #184 had four green checks at `406c00d`, but integration awaits its predecessor. #64 remains held.

Isolated candidate `perf/public-intent-prefetch`: restrict navigation prefetch to the root, planner, privacy and public service/story document route families; omit query/fragment data and exclude non-self targets, downloads, private/API/access paths, hidden documents, offline, Data Saver and 2g/slow-2g at each intent. Existing native navigation remains unchanged. MDN NetworkInformation and rel=prefetch references reviewed; no dependency, creative direction, content or production flag change. Local strict TypeScript compilation of the exact standalone script passed. Node VM harness against the original script reproduced four failures (three passes); the revised script passed all seven. New Playwright regressions are prepared but not executed locally against the site because repository DNS/checkout and dependencies are unavailable. Full hosted verification, real page rendering and performance measurements remain unverified for this candidate; no speed claim or gate bypass.

## Latest checkpoint — 28 November 2026

**Latest source phase:** `feat/planner-share-drafts` adds explicit WhatsApp/email draft links from allow-listed planning choices, preserving generic business contacts and copy fallback. Enquiry routing uses approved8686773095/email; registered9966973113 unchanged. New unit test red→green; full370-unit/type checks pass, browser/no-network/edit-link assertions added but unrun locally. No automatic send/receipt or production activation. Main includes #181 (`5d05fc7`) after all four checks green; #182's identical tested media tree now has main as merge parent (`bf2a101`) and awaits refreshed checks. #183 remains a separate progress-animation phase. Read current PRs and matrix before integration.

**Current source phase:** `perf/planner-progress-transform` replaces planner width animation with220ms scaleX, preserves progress ARIA/reduced motion, and adds forward/back/reset stable-layout checks. Full369-unit/type checks pass; browser regression/performance effects remain UNVERIFIED. Predecessors #181/#182 now carry the corrected phone-help fixture (WhatsApp radio blur, all assertions retained). Hosted held-pointer and kitchen-control scenarios pass; full refreshed checks remain required. No production gate changed.

**Hosted UI regression, not merged:** #181 initial head `c061b5a` failed4 browser focus assertions (263 passed/37 skipped). Inline blur feedback shifted Continue during pointerdown and prevented click completion. A pointer-safe deferred-blur repair plus held-pointer Continue/consent regressions is prepared; local366-unit/type checks pass, hosted GREEN remains pending. Preserve failing assertions. Security #180 is now merged as `df0b0ea` after all four hosted checks passed; persistence #179 remains merged. Descendant #182 must receive the repair before integration.

**Latest source phase:** `fix/home-loop-lifecycle` follows #181/#180, consolidating home kitchen playback onto the shared guarded controller and adding a Pause button. Shared loops now stop for hidden documents and honor supported Save-Data changes without undoing user pause. Two reproduced regressions fixed;10 focused loop tests/full369-unit suite pass; type check clean. Home-film browser tests added, unexecuted locally (Chromium absent); performance/visual claims remain UNVERIFIED. Persistence #179 is on main (`3fe1df6`); security/UI merge gates remain separate. No production activation or new creative direction.

**Latest application phase:** `fix/planner-inline-validation` improves field-local after-blur corrections, focus/help associations and consent targets. Full366-unit suite and clean Astro/type check pass; hosted browser/visual acceptance pending (local Chromium binary absent). Source review's Enter-key focus race addressed with guard/regression. No production gate changed. Persistence #179 is merged as `3fe1df6` after four hosted checks green; security #180 head `2a565e5` is a separate pending phase on main. See HANDOFF for verification commands/status and matrix for requirement-level limits. Earlier pending-plan-approval wording below is historical; the owner's subsequent autonomous-execution instruction authorizes these fix passes, without waiving creative/release gates.

**Subsequent execution authorization:** owner requested autonomous implementation after PR #179. Phase1 on `fix/enquiry-verification-response` fixes fail-open Siteverify status handling: error HTTP responses cannot establish verification even with success-shaped JSON. Four red regressions reproduced erroneous201; guard passes, full363-unit suite green, type/format/standard build verified. See HANDOFF and living matrix for exact evidence limits. PR #179 remains the persistence predecessor; application phases are now authorized without another planning approval, while release/creative/production gates remain. Rate-limit #64 is still held for entitlement/cost. No new visual direction or provider activation.

Owner supplied a permanent design/engineering directive (attachment sections1–17 plus explicit sections18–19) and requested immediate repository persistence. Main was rechecked at `f7848a8` (#178); ff-only pull was already up to date. The old #177/current-candidate block below is retained as historical context, not a fresh branch/deployment assertion.

Active writer: ChatGPT Work on `docs/master-design-directive`, documentation-only persistence phase. Canonical full directives, reconciliation/execution prompt, DESIGN index, entrypoint references and living requirement/technique matrix are prepared; prior audit/phase plan preserved. See [HANDOFF](HANDOFF.md) and [matrix](qa/DESIGN-IMPLEMENTATION.md) for current verification and phase boundary. No application source, dependency, database, notification, public-domain/indexing/intake or deployment change is included. Fresh Lighthouse/axe/runtime evidence stays owner-deferred and UNVERIFIED. Only draft #64 was returned in the open-PR reconciliation; its rate-limit entitlement/cost hold must not be duplicated or bypassed.

Existing staged application/creative/release gates remain binding. This persistence request is not blanket approval of every application phase or the proposed signature refinement. Resume authorized work from the concrete latest PR/commit after reviewing its status, not from stale historical entries.

## Current state — read this first

**Active writer: ChatGPT Work**, under the owner’s execution directive. Integrated main is `18209f8` (PR #177). PR #176 merged earlier as `f7bb851`. Held-event review head `9a65a5a` passed all four hosted checks before #177 squash merge. The earlier #176 final head `ad819c1` passed verify, cross-browser layout, editorial fixtures and Workers Builds before squash merge. The editorial job budget is now 15 minutes after a measured cold image build consumed 9m10s of the former 10-minute limit; no assertion was weakened. Superseded progress PR #161 is closed; #64 remains held for rate-limit account entitlement/cost evidence. This workspace has no unrelated changes or stashes; other machines’ local files remain inaccessible and untouched.

| Evidence class | Current boundary |
| --- | --- |
| Implemented on main | Complete operator answers and shared planner labels, recorded consent/disposition times, accurate unsuccessful eligibility wording, identifier-minimized status logs, photography fixture coverage and reconciled privacy/configuration docs. Notification sending and retention execution remain dormant. |
| Held review on main | Metadata-only authenticated held-event inspection, bounded indexed keyset paging, a shared 23-hour send-age boundary, inert rendering and stale-response protection. No send, replay, hold release, retention override or credential activation. |
| Current candidate | PR #178, `work/editorial-image-cache-20261127`: cache only `node_modules/.astro/assets` after `npm ci`, isolated by OS/architecture and lockfile/Node/config compatibility. No builds, assertions, permissions or commands are removed. YAML and structural comparison passed; final hosted checks and a measured warm run remain outstanding. |
| Locally verified | Held-event implementation: 359 unit tests passed; Astro/TypeScript zero diagnostics; formatting, both build variants and offline receipt harness passed. Native Node resolution initially failed in CI; the helper now uses its explicit TypeScript extension, and a child-process regression reproduces the failure before the fix and passes afterward. Independent source review found no blockers. Local browser downloads return403 and the Chromium wrapper lacks its binary; local workerd startup fails at `uv_interface_addresses`. Those hosted checks passed before #177 merge. |
| CI verified | #176 application code: 345 unit, 253 Chromium, 205 Workers-runtime and 68 Firefox/WebKit checks passed, with environment-specific skips. Final #176 editorial fixture job also passed. Held-event #177 also passed verify, cross-browser layout, editorial fixtures and Workers Builds. Current cache-only #178 needs its own hosted verification; no warm CI timing claim is made. |
| Deployed | Fresh main and staging build provenance confirms `18209f8`. Default active version `7088bbf5-35f5-4f41-8f64-5bc8f132b741`; staging `dae1d3b7-7daf-4d50-85c3-5084553698e5`, each 100%. Default retains assets/intake false only; staging retains isolated D1, fictional intake, Turnstile and three encrypted operator bindings, no sending credential. Source merge and deployment are not proof of authenticated transaction/inbox acceptance. |
| Runtime accepted | Owner reported OTP login reaching admin. Full fictional enquiry/status/audit transaction and Worker-integrated inbox receipt remain unproven; do not repeat authentication solely because historical notes predate the reported login. |
| Owner-gated | Exact unpublished service copy/coverage, testimonial permissions, genuine makeup media, booked-client/pending-delivery/audit policy, training-crawler choice, secure sending credential and explicit send approval, retention activation, public release/domain/indexing/real intake. |

**Remaining preparation boundaries:** photography composition exists and is covered by isolated responsive/accessibility fixtures without publication. Cars have one reviewed still and silent no-plate door clip in Git; additional originals needing plate treatment are inventory references unavailable in this checkout. No substitute imagery or approval references were created. Held-event inspection is read-only; disposition policy still gates resolution/replay. Audit/log retention recommendation remains explicitly unapproved in [privacy-retention.md](privacy-retention.md).

**Historical Claude evidence (25 Nov; preserved from PR #161, not independently repeated).** #159 addressed two visual defects; Claude reported rendered home/catering reviews at 390 and 1440 px without header/hero or footer overlap or clipped arches. All 11 distinct HEIC originals decoded with ffmpeg; selection/privacy review remained for branded goods M017 and personal names on M134 favour labels. The primary OneDrive checkout reportedly held stale uncommitted files already present on main and two stash entries. These local files are inaccessible to ChatGPT; preserve them. #156–#160 and #130 subsequently merged, superseding the historical pending-merge and inactive-operator claims. #64 remains held pending verified rate-limit cost/plan eligibility or an alternative. The source history in #161 remains available.

**Owner gates outstanding.** Five service-page approvals, testimonial permissions, genuine bridal makeup media, booked-client retention and pending-delivery policy, AI training-crawler choice, secure staging receipt-test credential and explicit send approval, plus the separate public release/domain/indexing/real-intake/notification approvals. Do not publish or send before approval.

## Historical execution records (superseded by the current state above)

**Latest integration — 25 November.** ChatGPT is the owner-authorized implementation writer; no existing branches were overwritten. PR #149 (dormant operator status, CI `45541232974`) merged as `e0ad1ec`; #150 (progressive gallery, CI `45541271522`) merged as `ae07167`. Both passed verify, editorial fixtures and Workers Builds before squash merging. PR #151 adds cross-browser layout/catering review evidence; its hosted checks must pass before integration. This branch adds the corresponding compare-and-set protection for unsuccessful disposition, without activating a route or retention job. Isolated SQLite reproduction confirmed the old statement could close a lead after its status changed, while the candidate statement rejects that stale action. Full branch CI is required; local repository checkout/browser verification is unavailable in this chat. #64 and #130 remain draft holds. No public release, live intake, indexing, notification or production migration was authorized or activated.

**Execution queue — ChatGPT Work takeover continuation.** GitHub integration is restored. PR #147 is merged as `af100d7` after successful CI `45539566164` (including 82 editorial browser tests); PR #148 is merged as `b7bdafe` after successful CI `45539914960`. PR [#147](https://github.com/immazhark/the-wedding-nest/pull/147) delivers gallery announcements and four-look regression coverage (`b2c9413`, CI `45539566164`); PR [#148](https://github.com/immazhark/the-wedding-nest/pull/148) fixes film visibility/play races/reduced-motion changes (`7a2730f`, CI `45539914960`); PR [#149](https://github.com/immazhark/the-wedding-nest/pull/149) prepares dormant operator status transitions (see `docs/operator-workflow.md`). Check GitHub for their current merge/check state before resuming. Required CI must pass and review threads must be resolved before integration.

**Combined local verification.** All three changes were cherry-picked into `work/combined-verification-20261125`: 269/269 unit tests, zero Astro/TypeScript diagnostics, formatting, standard build and submission-test build passed. Film changes reproduced three baseline failures and add seven regressions. Operator changes add twenty real-SQLite tests and passed independent security review. Browser execution remains unavailable locally; hosted CI must establish browser/runtime acceptance. No production gate, live route, migration or notification was activated.


**Repository.** Verified GitHub `main` at `c73404e6fd127cb499ea47f8bb9a844ed675020c` (#145, category-specific compositions). #142 (CSP fixes), #143 (progress reconciliation), #144 (Service structured data) and #145 are merged. GitHub CI run `45535164729` completed successfully. Only #64 and #130 remain open, both drafts. The earlier audit baseline is superseded.

**Active development writer — ChatGPT Work, 25 Nov 2026.** Dedicated branch `work/service-look-regressions-20261125`, based on `c73404e`; no existing branches overwritten. No repository writer lock was found; unpushed Claude changes cannot be inspected. GitHub connector access is restored using the repository-owner account; terminal GitHub authentication remains unavailable. Repository-backed integration now uses the authenticated GitHub connector.

**Cloudflare reconciliation.** Both deployed builds report commit `c73404e` and successful outcomes: main version `2dd324d7-b940-47b1-932c-8ba4bfa5d848` (build `a2046500-4eb2-45df-92f6-5c5db0fa9772`), staging version `f9193701-42a6-4340-a1ea-3f86cbb1012c` (build `8fc6e4a1-5f51-4f43-afc8-24bd535de22e`). Main has assets plus `ENQUIRIES_ENABLED=false`, no D1; staging has its separate D1 and enabled fictional intake. No infrastructure changes or customer-data reads. Read-only staging schema inspection also confirms the columns/indexes from migrations 0002–0004 and the `outbox_freeze_email_notice` trigger; `PRAGMA foreign_key_check` returns no violations. These migrations are already applied in staging, contrary to older historical notes. Staging planner GET returned HTTP 200 on this takeover (this does not verify submission or email delivery). PR #130 still needs authenticated environment/CI review before integration.

**Site state.** Main preview https://the-wedding-nest.mazharkhan-it.workers.dev/ is noindex with enquiry intake off and no custom domain. Only one service page is published (catering, owner-attested `TWN-PUB-2026-C0001`). Décor, Mehndi, Trousseau and Hospitality gallery pages are built and tested but **unpublished**: they need the owner's approval of the copy in `docs/service-page-drafts.md` and an approval reference for each. Home service doors play short silent category films on hover or focus (desktop only).

**Inherited verification state (before this branch).** Technically verified: unit (236), Playwright desktop and mobile, axe, console/CSP, overflow, and a 13-size x 5-page viewport sweep (320 to 1920, short laptops, landscape phones). Visually verified by screenshot: home, catering and the five planner stages at 390 and 1440. Not verified: real-time video playback and audio (all published clips are silent), slow-network behaviour, browser zoom beyond the 320 px width, cross-browser visuals on Firefox/WebKit.

**Media.** `docs/media-inventory.md` is the source of truth: 373 files (9 converted JPEGs M365-M373), 53 distinct videos probed with ffmpeg. Two HEIC originals still have no JPEG (`1000002088.heic`, `Floral/IMG_1540.HEIC`). Cars need a licence-plate blur before plated footage or photographs go live.

**Owner decisions outstanding.** (1) Approve or edit the four service pages' copy and issue approval references; (2) booked-client data retention; (3) testimonial quotes and permissions; (4) the production gates: domain attachment, public release, indexing, real intake, notification activation. Cleared on 25 Nov: faces, client names on invitations, plate blur, `twn.events` overlays ignored, no raw-meat imagery.

**Next executable priorities.** Publish approved service pages; cars (plate blur) and photography/film pages; Makeup (needs genuine photography); service-page SEO/structured data from verified facts only; operator enquiry workflow and email receipt test (owner-gated); cross-browser visual pass.

## Current staging readiness — 24 November 2026

- Source implementation through #129 is merged; main at this check is `710b1fbbbde5476ee0429dbfb039d4690dbd1684`. #124/#125 contain release/privacy/retention preparation; #127/#128 contain the dormant email adapter/consumer; #129 contains the offline-default manual provider receipt probe. Latest functional validation: 226 unit/component tests, build/type/format checks and full GitHub browser/runtime CI passed for #129.
- Under the owner's continued implementation authorisation, applied migrations **0002, 0003 and 0004** only to the verified isolated `twn-enquiries-staging` database (`7a2c8b44-f24d-48e6-ba95-56aa039d60e8`). Schema read-back confirmed every new column, both added indexes and the notice immutability trigger. Foreign-key check returned no violations. No enquiry payload was read, classified, backfilled, deleted or dispatched; no cleanup was scheduled. These additive schema changes do not activate their dormant callers.
- Created GitHub environment **twn-email-receipt** and visibly verified required reviewer **immazhark**, administrator bypass **disabled**, exactly branch **main** allowed and **zero tags** allowed. Prevent-self-review remains off so the sole owner can approve their own manually initiated workflow. This is an approval gate, not separation between the owner and an agent using the same account. No environment secret or variable exists; no credential was created or entered.
- Public Worker recheck: intake disabled and no D1 binding. Isolated staging still points only to the named test database and exact staging Origin. No live delivery, real messages, public domain attachment, indexing or real intake was activated.
- Post-migration HTTP GET checks of the staging homepage and `/api/enquiry` both returned 403 from this execution environment. This does not establish an application regression or a successful intake check; no real submission was attempted. Schema and binding verification above succeeded independently.
- Remaining secure owner step: create a domain-restricted sending-only key and put it directly in the protected environment as `TWN_RESEND_STAGING_API_KEY` (never in chat). The real fictional receipt probe remains unrun and must be separately approved; its result would prove only the provider path until inbox receipt is confirmed. Deployed Worker/consumer integration and live operator/retention procedures remain outstanding.

The implementation snapshots below retain the status and test counts at the time they were written; their old "not applied" or unmerged statements are superseded by this current section.

## Historical retention implementation snapshot — 24 November 2026

Older entries below are historical. Sections marked "(not yet merged)" were written before their branches merged (#124, #125 and later).

## Retention and privacy follow-up — 24 November 2026 (historical; merged as #125)

Branch `feat/unsuccessful-enquiry-retention-20261124` follows the release-readiness candidate. Adds migration 0003 (not applied), explicit unsuccessful disposition/90-day clock, aggregate preview and bounded guarded deletion primitives. Active/booked/unknown-clock records are protected; pending deliveries are counted and held for review. No deletion job, API route, sender or migration execution is enabled. Adds an honest pre-launch privacy notice, linked from footer and planner; this is not a final operational/legal approval.

Focused real-SQLite retention tests pass (14 tests in worker-sqlite suite). Full branch unit/component suite: 194 passed; Astro check: zero errors, warnings or hints; formatting passes. GitHub build/browser/runtime CI remains required. No customer database was read or modified.

## Execution update — 24 November 2026 (historical; merged as #124)

Branch: `feat/prelaunch-release-readiness-20261124`, based on `e2f76d8a77a3fd8bdee31fced2bb00cbdce89fb5`. Scope: default-off public-display flag with test warning precedence, official-logo OG/Twitter sharing image, and a build-time indexing guard requiring explicit public release plus disabled default workers.dev/version previews. Current Wrangler flags and Cloudflare settings are unchanged. Main remains noindex with intake disabled.

Owner confirmed notification destinations WhatsApp +91 86867 73095 and theweddingnest.events@gmail.com, privacy contact at that email, and 90 days for unsuccessful enquiries. Owner subsequently confirmed the clock starts when marked unsuccessful. Booked-client retention, pending-delivery handling and authenticated deletion process still need definition. No sender, retention job, migration or live intake is activated.

Checks: 21 focused release/host/component tests pass. Prepared candidate previously passed 177 unit/component tests, three static build variants and six direct HTTP metadata/image checks; that is not a browser pass. Current full branch verification is in progress. This execution environment blocks browser sockets and local Workerd network enumeration; GitHub CI must establish those checks before acceptance. Existing owner-review PRs #114/#120, testimonial PR #122, rate-limit hold #64 and docs PR #123 remain open and are not duplicated.

The following reconciliation is historical; the execution update above is newer.

Current state first. GitHub and Cloudflare live records remain authoritative for commits, checks and exact deployed versions. This snapshot is not a production-launch approval.

**Repository baseline at this update:** `main` at `4bf9612` (#118), CI green (run 44843967280). Open PRs, both drafts: #114 (lighter hero scrim, awaiting owner creative approval) and #64 (staging rate limiting, held for Cloudflare entitlement/cost review). Governance checked 21 Nov: no rulesets, `main` not branch-protected (owner decision, no change made). The repo is **public** although early docs said private: owner decision pending (founder's personal number, team photo and portrait film are in public view). Cloudflare deployment provenance was last confirmed 19 Nov; re-check before relying on it.

## Creative direction (approved by the owner and merged in #104)

"The Grand Entrance": dark royal register (kohl, garnet, emerald, saffron), cinematic opening with a muted film loop on large screens, GSAP scroll story (idle-loaded, home only), gold dust, jewel-toned service doors with real photographs, kitchen arch, two owner films (download only on play), cinematic catering and story page templates, royal planner styling, persistent dark header with curtain page transitions and link prefetch. Full rationale, measurements and open items: `docs/creative-direction-grand-entrance.md`.

- Checks on the latest push: `verify`, `editorial-fixtures` and Workers Builds pass. Chromium desktop/mobile e2e, WebKit and Firefox film/home checks pass.
- Lab (4x CPU, ~1.6 Mbps): mobile LCP ~1.9-2.3 s, desktop ~2.3-2.4 s, CLS <= 0.001; planner interactions <= ~96 ms; mobile menu open/close ~100-200 ms / <= ~120 ms after the page lock was moved to the frame after the menu paints (it was 170-340 ms). Lab only; no real-user data.
- Owner media: private register outside the repo (`TWN-REL-2026-T0001`-`T0018`). Number plate blurred before use. People are identifiable in the team photo and portrait film; owner to confirm comfort. Film audio unverified for speech (captions may be needed).
- Merged to `main` on 19 Nov 2026 after the owner said "merge it". Previews remain noindex; no domain, indexing or live enquiries.

- **19 Nov follow-up (branch `feat/luxury-photo-hero`):** owner removed the hero film loop (photograph only); gallery section and footer invitation restyled to the dark royal register. Remaining sections and copy still to refine.
- **19 Nov (feat/services-occasions-luxury):** services get a faint jaali ground, a saffron-diamond ornament divider and chip links; occasions get large outlined numerals and pill links for other celebrations. 
- **19 Nov (feat/planner-luxury):** plan page hero gains the nested-arch ornament; the planner stage gets the jaali ground; selection tiles get brass hairlines and a diamond mark; the active step carries a saffron diamond. Visual only: validation, privacy and accessibility logic untouched. 
- **19 Nov (feat/catering-flagship):** the four catering menus render as menu cards (tagline, labelled courses, dishes marked with saffron diamonds) via a presentation-only parser, `src/lib/services/menu.ts`, which never changes the approved words (a test proves no word is lost). Add-ons stay prose and no prices were added. Story template check and copy review are next.
- **19 Nov (fix/mobile-review):** reviewed home, plan, catering and 404 at 390px. Fixed published phone numbers wrapping mid-number (nowrap, with e2e regression) and made the door numerals legible over photographs (dark pill).

## Visual review, 21 November 2026 (local dev, Chromium; 320/360/390/768/1024/1440)

Evidence: viewport screenshots at 390 and 1440, programmatic sweep of all six widths on home, plan and catering pages. Not yet reviewed: real touch devices, WebKit/Firefox visuals, tablet screenshots, planner step screens, story template.

- **No horizontal overflow** at any width on the three pages. No content stuck hidden after a full scroll; reduced-motion shows content and hides the kitchen video. Astro dev-toolbar at the bottom of local screenshots is not part of the site.
- **Fixed (#112):** mobile hero lede clipped by the arch overlap.
- **Open, art direction (needs owner preview before merge):** (1) the hero scrim leaves the lower ~40% murky and hides the floral stage, especially on mobile; (2) the catering arch loop is a flat saffron close-up that does not read as food, in the biggest catering moment; (3) the "Makeup & beauty" door uses a mehndi-hands photo, so the image implies a service it does not show; (4) the hall-stage photo repeats across hero, décor door and gallery; (5) the preview banner still says "placeholder imagery" though the photographs are real.
- **Story template (checked locally with fictional text and real approved photos, files removed afterwards):** layout, type rhythm and mobile reading width are good and ready for real content. Nit: a few thin gold vertical lines hang under the hero image and look accidental. Real content still needed: approved story facts, attribution and permissions.
- **Catering journey (390px):** menu cards are well made and the planner hand-off is clear. Gaps: the page hero is a blurred chandelier (décor, not food); four menus stack for about 1,500px per menu, so comparing them means long scrolling (a compact compare strip or menu switcher would help, owner preview first); the planner's "preview, enquiries can't be sent yet" notice fills the first mobile screen until intake is switched on.
- **Low severity:** standalone phone/WhatsApp links are 20-25px tall on mobile and desktop nav links 19px tall. Inline or spaced, so not a WCAG 2.5.8 failure, but larger hit areas are worth adding when the footer is next touched.

## Current implementation

| Area | State |
| --- | --- |
| Website | Astro 7, strict TypeScript and Tailwind 4. Homepage, five-stage planner, review/confirmation and 404. Creative pass 1 and official logo approved; photography and public claims remain gated. |
| Main preview | https://the-wedding-nest.mazharkhan-it.workers.dev/ — intake disabled, no D1 binding, noindex, no custom domain. |
| Branch previews | Fixed in #11. Wrangler declares explicit preview-safe variables; enquiry intake stays off. Branch URLs are temporary and may disappear after merge. |
| Isolated staging | https://the-wedding-nest-staging.mazharkhan-it.workers.dev/ — isolated APAC D1, public Turnstile test keys, exact staging Origin allow-list and fictional-data-only notice. |
| Enquiry reliability | Server-side Turnstile fetch and JSON consumption have a 10-second deadline; timeout returns retryable 503 before any write. Browser script loading also has a 10-second deadline, cleans failed scripts and retries through Back → Review. Late script loads cannot render hidden review widgets. |
| Privacy | Browser drafts exclude names, numbers, locations, notes and consent. Enquiries and an outbox event are stored atomically. A separate read-only impact estimator (#49) returns only retention counts; no deletion job or agreed production retention. |
| Enquiry correctness | Reused idempotency keys acknowledge only identical validated details, including the concurrent-key race (#48). Changed details yield a conflict and a visitor-initiated fresh-send path, preserving answers. |
| Notification foundation | #50 adds a dormant outbox lease/claim/ACK/retry core and additive v2 migration, **not applied** to Cloudflare. #51 adds a validated plain-text internal notice renderer. No recipient, provider, scheduler or send endpoint is configured; outbox events remain unsent. |
| CI | Formatting, strict type checks, unit tests, production/test builds, desktop/mobile Playwright and axe, local Workers runtime, plus a separate disposable synthetic-content editorial browser job (#46). Separate deployed staging browser tests use real dummy-key verification and the live API without mocks. |
| Conversion | Homepage occasions and listed service interests open the planner with allow-listed preselected choices (#41). Hidden specific services are cleared and rejected when full planning is chosen (#40). |
| Editorial publishing | #43 adds consent-paired, owner-gated event story pages; #44 adds owner-gated service detail pages. Neither publishes a page without approved source records. #45 links pages from the homepage only after such records exist. |
| Release gates | Production domain, indexing, real enquiry intake and unapproved business content remain owner-gated. |
**Authentic media:** Build-time exact photo/manifest pairing with permission and private release references. PR #37 rejects unreviewed files of normally enumerated types from the event directory; no approved event originals are yet published.

**SEO foundation:** Canonicals, robots, launch-gated sitemap and verified Organization JSON-LD (#38). Unapproved LocalBusiness details, reviews, ratings and contact facts are not added.

## Since the 16 November reconciliation (PRs #52–#94, merged 16–18 November 2026)

Verified against GitHub on 18 November 2026 (India): `main` at `8a56997` (#94). #64 is the only open PR (draft, on hold). Do not repeat any of the fixes below.

- **Planner validation and accessibility (#54–#63):** malformed or duplicate selections, guest counts and date fields are rejected or scrubbed; field errors are focused, ARIA-associated, cleared when answers become valid and kept until the rejected answer changes; stale error descriptions and reset state are fixed.
- **Draft and privacy hardening (#65–#71, #73):** durable enquiry IDs kept out of logs; saved drafts allow-list scalar values and sanitise selections; hidden services are not persisted; contact autofill disabled while intake is off.
- **Preview planner (#72, #74–#85):** first question fits the initial mobile viewport; screen-reader step announcements; preview plans can be reviewed and copied without contact details, with manual copy fallback and stale-confirmation clearing; contextual occasion/service links preserve compatibility; non-wedding celebrations have direct links; Instagram fallback readable without JavaScript.
- **Enquiry intake and notifications (#86, #87, #89):** malformed explicit marketing consent rejected; dormant notification claims keep moving under contention; malformed phone grouping rejected while ordinary international formats (`+91`, `(040) …`, `+44 (0)20 …`) remain valid. One shared validator serves browser and Worker.
- **Navigation (#88):** primary navigation stays visible, in-header and free of horizontal overflow at 360px without JavaScript; covered by an e2e regression.
- **Operating instructions (#90):** root `CLAUDE.md` now records verified commands, `docs/progress.md` as canonical task state, and operating rules; `AGENTS.md` stack wording reconciled with the implemented stack.
- **Live check (18 November):** both Workers return `x-robots-tag: noindex, nofollow` and a robots meta tag with a restrictive CSP. Bindings and deployed-commit provenance were not re-audited this session; use Cloudflare builds-by-version before relying on them.
- **Hardening and polish (#91–#94):** #91 reconciled this file; #92 (`d03e59a`) makes the Worker entry return a generic JSON 500 for unexpected enquiry-handler throws, never logging request data; #93 (`5c8712a`) gives the header home link an explicit `aria-label` because WebKit does not name a link from inline SVG `<title>` (axe failures in WebKit); #94 (`8a56997`) preloads the two critical latin variable fonts, cutting throttled mobile home LCP from about 2.0–2.6 s to 1.3–1.7 s, with a once-only-fetch e2e test.
- **Cross-browser check (18 November, local, not in CI):** Firefox and WebKit (desktop and mobile) ran the full e2e suite. Real defects were the WebKit logo-link name (fixed in #93). Remaining failures were environmental: Playwright WebKit does not Tab to links (skip-link test), mobile WebKit lacks `mouse.wheel` (sticky-header test), and load-related Firefox timeouts that pass in isolation. Opt-in `npm run test:e2e:cross` (Git Bash; one-off `npx playwright install firefox webkit`) now runs Firefox, desktop WebKit and iPhone WebKit, skipping those two undrivable tests; Chromium desktop/mobile remains the CI gate.
- **INP (18 November, Pixel 7 emulation, 4x CPU throttle, planner taps and Continue):** worst interaction 104 ms, under the 200 ms good threshold. Single-machine lab data, not field data; no change needed.
- **Owner contact details (18 November):** phone, email and Facebook supplied by the owner now appear in the footer, planner fallback and Organization JSON-LD; WhatsApp (same number), address and hours were added the same day; opening days stay unclaimed and hours are not in JSON-LD. twn.events is a former domain the business does not own; never reference it. Canonical domain remains theweddingnest.in; previews stay noindex.
- **First photography (18 November):** the owner stated permission exists for every uploaded image and video. Four originals (hall stage hero, stage seating, groom portrait, favour box) are in `src/assets/events/` with `src/content/media/tranche-one.json`; resized to 1500–3200 px with metadata stripped. Release refs `TWN-REL-2026-T0001`–`T0004` are opaque batch references backed by that owner statement; the private register is kept outside the repo, and the owner should keep a matching record. Catering is the owner's main business and is not yet on the site; a catering page, other photos, videos and number-plate blurring are next.
- **Catering page and contacts (18 November):** catering is the owner's main business. `src/content/services/hyderabadi-wedding-catering.json` publishes the four packages (Deccani Delight, Nawabi Zaiqa, Daawat-E-Khaas, Shahi Dastarkhwaan) and add-ons from the owner's deck, with customisation and no prices; approval ref `TWN-PUB-2026-C0001` is an owner-attested batch reference. Business line 9966973113 (calls and WhatsApp Business); founder Mohammed Ather Khan's personal 8686773095 is published at his direction; open every day 9 am to 12 midnight. CI editorial fixtures moved to the `guest-hospitality-hyderabad` slug so they no longer collide with the real page.
- **Dependency alert:** Dependabot #1, picomatch <= 4.0.7 (ReDoS), has no patched release and is a build-time transitive dependency of astro, vite and vitest. Not reachable from the deployed Worker; revisit when upstream ships a fix.
- **Open:** #64 (staging enquiry rate limiting) stays draft until Cloudflare entitlement, pricing and approvals are verified. It must not be merged or activated before then.
- **Local note:** `npm run build:submit` uses POSIX env syntax and fails under the Windows npm shell; run it from Git Bash or let CI do it.

## Earlier merged work

- #51 (`777cfe39`): private, validated, plain-text operational notice contract, no transport or recipients.
- #50 (`de479d8`): dormant outbox leases, stale-token fencing, bounded retries and v2 SQL migration; not applied or activated.
- #49 (`27f11e80`): read-only, aggregate-only retention assessment, no deletion route/cron.
- #48 (`e2364a8e`): stored-payload-bound idempotency, conflict recovery and browser/SQLite regressions.
- #47 (`1cd06e8b`): preserve approved story occasion in five-stage planner.
- #46 (`c0235bb5`): disposable synthetic CI pages exercise approved editorial route layouts without public mock content.
- #45: approved-only homepage discovery for portfolio stories and service details; fallback continues to the planner.
- #44 (`ad0cf8e`): strictly approved service-detail page generation and an editorial template; no source records yet.
- #43 (`f249258`): case-study routes tied to owner-reviewed stories and exact released original event images; zero public stories.
- #41 (`f79aaf6`): contextual homepage occasion/service links with safe URL intent, privacy-respecting draft merging, and browser/unit coverage.
- #40 (`7461d33`): clear specific-service selections on scope changes, cleanse restored drafts and reject inconsistent full-planning payloads.
- #38 (`890476e`): minimal safe Organization structured data with verified name, registered domain and Instagram profile, unit/browser tests; no invented address, phone, reviews or price information.
- #37 (`7a5a634`): fail-closed all-file scan for staged event assets beyond importable photo extensions; no images published.
- #36 (`d170bf4`): reject duplicate occasion, service and style selections in submitted enquiry data.
- #35 (`e237736`): deterministic simulated Turnstile readiness in desktop/mobile submission tests; previous flaky `main` CI was repaired.
- #34 (`e0a7882`): only acknowledge stored enquiries for HTTP 200/201 plus valid UUID.
- #33 (`562661e`): exact image-to-approved-manifest pairing in the homepage catalog.
- #32 (`a8b381d`): dormant privacy-safe single-lead deletion core, without an exposed route or automatic deletion.
- #10 (`2417182`): intake/storage failure handling, malformed or stalled submission responses and navigation locking.
- #11 (`8e24166`): missing Wrangler `previews` block fixed; isolated staging D1 created and schema applied.
- #12 (`79f9e42`): isolated staging deployed and verified. Real desktop/mobile submissions passed in GitHub Actions; HTTP tests confirmed 201 creation, 200 idempotent retry and one matching outbox row.
- Verification reliability follow-up: regressions reproduced stalled backend fetch/body consumption and indefinite/poisoned browser script loads before the fixes. Added deadlines, abort/cleanup, retry recovery and late-load browser regressions.
- Cloudflare staging build configuration now watches `main`, replacing the deleted `codex/staging-enquiry-validation` branch. It still deploys only `--env staging` with test-only build variables.

## Next work

1. Verify current merged `main`, the combined CI run, and Cloudflare Workers bindings on every takeover. The public Worker must stay noindex with intake disabled and no D1, while staging remains fictional-data-only.
2. Obtain exact business-owner approval of original event photographs, usage permissions and individual testimonials before publishing any of them. Existing image placeholders are deliberately honest.
3. Resolve [launch-decisions.md](launch-decisions.md): named lead-response owner, recipient/channel, privacy contact, retention and verified business details. The notification contract and v2 migration are **not deployed as a delivery pipeline**. Before any sender, explicitly approve and apply the migration in isolated staging, require provider-side idempotency, and test fictional records. Outbox events remain unsent, production lead collection disabled.
4. Independently review the final responsive/cinematic creative result using approved photography, measurable accessibility/performance, and the Cloudflare preview before permitting any domain, indexing or real-enquiry activation.

## Verification commands

- `npm run verify`: full project checks, including local browser and Workers-runtime suites.
- `python scripts/verify_staging.py`: Python 3 + curl; fictional data only, live HTTP guards, durable creation and duplicate retry.
- `npx playwright test --config playwright.staging.config.ts`: real deployed desktop/mobile submission against the separate staging Worker.

The cloud browser previously reached staging review but could not complete loading the external verification script. GitHub's actual deployed desktop/mobile tests passed; the browser deadline now prevents an endless wait in that failure mode.

## Earlier milestones

#1 tooling; #2 handover; #3 scaffold/planner; #4 standing merge authorisation; #5 review follow-up; #6 enquiry API; #7 approved creative pass/logo; #8 gated Send step; #9 authentic testimonial policy.

Initial tooling restrictions and scaffold-only handover reports are historical. Cloudflare MCP is connected; no Cloudflare credentials are committed to GitHub.

- Event story template: jaali ground, arch crown on the hero and a hairline ornament before the gallery, so a future story matches the rest of the site. Not visually reviewed: no story is published and no fixture renders the page.

### Follow-up, 21 November 2026 (later)

- Merged #116: story hero arches now end with the headline block, so no stray gold lines under the photo. Merged #117: footer link tap areas extended to the 32px row pitch (no visual change).
- Hero checked in Firefox and WebKit at 390 and 1440: no horizontal overflow, copy clears the arch, layout matches Chromium.
- Planner at 390: every field has a label; all planner buttons are 44px or taller. Remaining small targets are inline header and footer text links, which meet WCAG 2.5.8 through spacing.
- Still awaiting owner: #114 scrim approval, catering hero and arch-loop imagery, makeup door photo, banner wording, repo visibility, and all production gates.
- **#114 evidence (21 Nov):** compared the #114 preview with the main preview at 1440 and 390. Floral stage, sofas and stage floor are clearly visible on #114; headline, lede and CTA stay legible on both. Branch changes only `src/styles/global.css`, mergeable and clean against current `main`. Superseded and merged on 25 Nov (rebased replacement of #114).

### 22 November 2026

- **Merged #121:** editorial fixtures now sweep 320/768/820/1024/1280px on the synthetic service and story pages (no overflow, no image past the viewport). Story template is therefore covered at tablet widths; it still has no real content.
- **Draft #120 (owner review):** catering "Choose a menu" jump bar (no JS; name + approved tagline linking to each menu card). CI green. Needs owner visual approval.
- **#122 (testimonial framework):** zero-by-default, owner-gated quote model (`src/lib/testimonials/`, content in `src/content/testimonials/`), editorial quote section on home that renders only when approved records exist. No ratings, counts or Google text by design. Needs real, permissioned quotes to show anything.
- **Still awaiting owner:** #114, #120, catering hero and arch-loop imagery, makeup door photo, banner wording, repo visibility/branch protection, first real story facts, quote shortlist and permissions, all production gates.

### Email delivery preparation, 24 November 2026

- #124 release/share/indexing safeguards and #125 draft privacy/unsuccessful retention are merged; main `096b846` was verified against its tested tree and successful Cloudflare preview build.
- Owner approved the four email-authentication DNS records; added DNS-only and read back without replacing existing records. Provider subsequently verified the domain and all four records.
- Added a dormant single-attempt email adapter with a fixed operator recipient, event idempotency key, conservative age cutoff, timeout and safe result classifications. No Worker import, cron, credentials, live sends or migrations. See [email-notifications.md](email-notifications.md) for consumer/credential/receipt gates.

### Durable email consumer preparation, 24 November 2026

- Merged #127 after all GitHub checks succeeded, including verify, editorial fixtures and Workers Builds; merge commit `1fe3849`.
- Added a dormant single-event consumer and unapplied migration 0004: immutable validated notice snapshots, guarded live leases, bounded retries, operator-review holds, atomic provider-acceptance acknowledgement and cascade deletion. No customer record was read, no migration applied, no secret created and no email sent. All new delivery tests use real in-memory SQLite with a mocked provider.
- Public launch, indexing and real intake remain off; secure credentials, isolated staging migration/receipt test, operator/backup and held-record procedures remain activation gates. Owner-facing design PRs remain separately reviewable.

### Manual receipt-test controls, 24 November 2026

- #128 merged as `f4ac1d4` after full GitHub verify/editorial/Workers checks. Its migration and consumer remain inactive at the provider.
- Prepared a manual-only fictional receipt workflow with an offline default, fixed test-labelled message, separate test idempotency namespace, explicit confirmation and protected-environment secret boundary. No new packages. Node 24 offline script and receipt gates are tested; no real send or key provisioning.
- Secure owner-only setup and the exact fictional message are in [email-notifications.md](email-notifications.md). Environment protections and a domain-restricted sending-only secret must be configured directly in provider/GitHub dashboards before a separately approved real probe. The provider probe does not prove Worker/D1 delivery.

### 25 November 2026: home catering loop from the new media

- Owner cleared faces, client names, plate blur, `twn.events` (ignore) and no raw-meat imagery for the new collection (`docs/media-inventory.md`, #132).
- Home kitchen arch now plays a silent 6.6 s plating clip (M081; 720x900, 0.9 MB, no audio, poster from the plated dish) instead of the flat saffron pot. Checked at 390 and 1440: plays, no horizontal overflow. Catering-page hero and Makeup door stay with #126.
### 25 November 2026: media collection inventory

- `docs/media-inventory.md`: 364 files in TWNMedia (308 images, 56 videos), 26 exact duplicates, 11 distinct HEIC files blocked (HEVC), all decodable images viewed on contact sheets, all videos frame-sampled but **none reviewed in full**. Nothing integrated yet. Owner decisions on faces, client names on cards, plates and overlays are listed there.
- #123 conflicted with `main`; replaced by #131 (merged). #133 (merged) swaps the home catering loop for a real plating clip.

### 25 November 2026: gallery reel (new media, first still-photo integration)

- Home gallery gains a seven-frame mosaic below the original three (`src/content/media/tranche-four.json`, refs `TWN-REL-2026-T0019`-`T0025`, owner-attested 25 Nov): night garden seating, groom in a doorway, couple holding hands, nikah signing, gold place settings, saffron biryani, henna hands. Derivatives 1200-2400 px, 248-408 KB, EXIF stripped. Portraits sit in arches; desktop rows end level; one column on phones.
- Checked on a production build at 1440, 820 and 390: all seven load, no horizontal overflow. New guard test `tests/unit/media-manifests.test.ts` (unique release refs and alts, files exist).
- Still not integrated: décor/home-event backdrops, cars (plates need blur), favours beyond existing, more videos.

### 25 November 2026: décor door no longer repeats the hall stage

- The "Décor, florals & staging" door on home now uses the marigold-and-jasmine lattice backdrop (`M154`, `T0026`, 1300 px, 375 KB) instead of the stage-seating photo that also appears in the gallery and hero. Closes open item 4 from the 21 Nov visual review. Checked on a production build at 1440 and 390: title legible over the scrim, no overflow.

### 25 November 2026: hero clipped on short windows (fix)

- Owner reported overlap in the hero/header. Reproduced on the live preview: on windows shorter than the hero copy (about 1366x650 laptops, 1280x600, landscape phones) the stage was a fixed height with the copy pinned to its bottom and `overflow: hidden`, so the first headline line slid under the sticky header and was cut off. The stage now uses a `min-height` floor and grows with its copy.
- Regression test `tests/e2e/hero-fit.spec.ts` (five viewport sizes): failed on main for four of them (headline top 1-80 px vs 106 px header), passes after the fix. Desktop and mobile e2e for site, visual-review and performance specs all pass locally (96).

### 25 November 2026: catering recovery (owner-reported defects, reproduced and fixed)

Reproduced from the owner's laptop screenshots (about 1900x870 Chrome) and Playwright captures of every page. Causes and fixes:

- **Hero headline under the header:** fixed-height stage + bottom-pinned copy + `overflow: hidden` (fixed in #137, regression test `hero-fit.spec.ts`).
- **Duplicate closing band and arches poking into the section above:** the footer always rendered its own "Begin planning" band, even right under a page's own closing invitation and on the planner page itself; its decorative arches had a fixed 3:4 aspect and grew taller than the band, so they rose 183 px into the previous section (on the plan page they were clipped by the hero). The band is now opt-out (`invite={false}` on service pages and the planner) and the arches are sized from the host, so they always fit. Tests fail on live main, pass here.
- **Catering photographs "random between menus":** a hard-coded `index === 1` dropped a three-photo strip into the menu list; small derivatives (2000 px at about 150 KB) were upscaled into 580 px columns. Replaced by a composed page: split hero (crisp biryani/hall photograph beside the title, no scrim, no blur, `quality=80`), one fresh derivative per menu card (Deccani platter, Nawabi biryani, Daawat grill, Shahi haleem) paired in menu order, a "From the pot to the plate" kitchen film (silent, poster, visible-only autoplay, real Pause button, poster under reduced motion), a saffron-dessert arch composition listing only dessert names already approved in the menus, add-ons, the team and one closing invitation. The menu jump bar from #120 is folded in.
- **Service journey:** the hero's primary action now goes to the menus (see the service first); planning stays as a secondary link and in the closing invitation.
- New media: `src/content/media/tranche-five.json` (T0027-T0032), `public/media/catering-pot-to-plate*.{mp4,jpg}` (M107, 0.3-11 s). Supersedes #126 (hero swap) and #120 (jump bar); both can be closed.

### 25 November 2026: service gallery template (pages awaiting owner approval)

- Shared gallery primitives: `Gallery.astro` (mosaic that keeps each photograph's own proportions; native `<dialog>` lightbox with Escape, arrow keys, previous/next, focus returned to the tile) and `LoopFilm.astro` (silent film, poster first, visible-only autoplay, Pause control, poster under reduced motion), reused by catering. Gallery-first services open on a wide photograph, then the mosaic, then the particulars (see the work before planning).
- Media prepared: `tranche-six.json` (T0033-T0058, 26 photographs: floral/décor, henna, trousseau trays and gift packaging, table settings), `public/media/trousseau-packing*.{mp4,jpg}` (M230, 0.9-14.5 s, silent), plus per-service selection and order in `src/lib/services/photos.ts` for décor, Mehndi, trousseau and hospitality.
- **No service page is published.** Each page needs the owner's approval of its exact copy and an approval reference (`docs/service-publication.md`). Draft copy for four pages is in `docs/service-page-drafts.md`. I did not create approval references myself. Until records exist the site keeps linking those services to the planner.
- CI coverage without publishing anything: the synthetic editorial fixture page (guest-hospitality slug, CI-only build) now renders the real gallery, and a new editorial test opens the lightbox, steps with the arrow key, closes with Escape and checks focus return; unit test `service-media.test.ts` checks every requested photograph is declared in a manifest and never repeated.
- Cars (licence plates need blur), photography/film and makeup (no photography supplied) are not yet built.

### 25 November 2026: lighter hero scrim (supersedes #114)

- #114's scrim, rebased onto the current hero (after #137): the floral stage and floor now read as the subject; headline, lede and CTA stay legible (compared against main at 1440x900 and 390x844, same capture method). CSS only (`.grand-scrim`, plus a soft text shadow on hero copy). #114 closed as superseded.

### 25 November 2026: living doors, converted photographs, real video review

- ffmpeg 9.1 (winget `Gyan.FFmpeg`, local only, no uploads) now gives a real review toolchain: every video probed, scene cuts and audio levels measured, timestamped sheets at 1-2 s spacing (see `docs/media-inventory.md`). Playback and listening are still not done, so published clips stay silent.
- The nine converted JPEGs (M365-M373, `Packing/`) are in: tulle-wrapped baskets, suitcases, satin pouches and henna cones. `tranche-seven.json` (T0059-T0065) feeds the trousseau and Mehndi galleries (pages still awaiting approval) and the home Gifting door photograph. Two HEIC originals (`1000002088.heic`, `Floral/IMG_1540.HEIC`) still have no JPEG.
- Home service doors wake a short silent film on pointer hover or keyboard focus (desktop, fine pointer, no reduced motion, no Save-Data; nothing downloads before that): Catering, Décor, Photo & film, Cars. Four e2e tests (`living-doors.spec.ts`).
- Cars loop uses M029 (decorated hood, no plate visible); plate blur is still required before any car footage with a visible plate (M362).

### 25 November 2026: Service structured data

- Service pages now emit schema.org `Service` JSON-LD (name, description, canonical URL, provider linked to the Organization `@id`, area served = Hyderabad, Telangana), built only from the owner-approved page record. It never carries prices, ratings, reviews, offers or availability (unit and e2e tests assert this). Applies automatically to every service page that is later approved.

### 25 November 2026: CSP inline-style defect and test gap (fixed)

- A full viewport sweep (13 sizes x 5 pages, including 320 px, short laptops and landscape phones) found one real defect: the film frame and gallery tiles set `aspect-ratio` through an inline `style` attribute, which the site's Content-Security-Policy blocks. On the live site the gallery tiles would have collapsed once service pages publish. Both now use the image's own width/height (gallery) and a CSS ratio (film).
- Why it was missed: the real catering page was not in the site-wide axe/console/overflow/metadata tests, and the editorial fixture test only clicked the lightbox. The catering page is now in `PAGES`, and the fixture service page has a no-console-or-CSP-error test.

### 25 November 2026: service looks (category-specific compositions)

- The four prepared service pages no longer share one recipe. Each service declares a `look` in `src/lib/services/photos.ts` (shared accessible gallery and lightbox, different composition): Décor opens full-bleed and uses an editorial grid of fixed row proportions; Mehndi sits on saffron paper in two large columns; Trousseau on ivory in three columns with the packing film; Hospitality opens split on the banquet photograph and uses justified rows of equal height (a horizontal rail was rejected: it fails the "every photograph stays inside the viewport" fixture check, which stays unchanged). Catering is unchanged. A light chapter breaks the dark-and-gold sameness the audit flagged.
- Reviewed as rendered pages at 1440 and 390 using throwaway local drafts (deleted); the pages themselves remain unpublished pending approval of `docs/service-page-drafts.md`.

### 25 November 2026: search, answer-engine and AI-discovery foundations

- `docs/search-visibility-plan.md`: verified (25 Nov, official sources) what Google, OpenAI and Anthropic document about search, user-request and training crawlers; what stays gated; what is executable next.
- robots.txt now has an owner-decision switch for model-training crawlers (`GPTBot`, `ClaudeBot`, `Google-Extended`, `CCBot`; build variable `PUBLIC_AI_TRAINING=disallow`). Default unchanged; the preview stays `Disallow: /` for everyone; search and user-request crawlers are never listed. **Owner decision:** recommended to opt out of training crawlers.

### 25 November 2026: Work takeover — gallery accessibility and regression matrix

- Implemented on `work/service-look-regressions-20261125`: polite, atomic lightbox-caption announcements so assistive technology can announce photograph changes; CI-only fixtures for all four service looks, with narrow/short viewport containment, header clearance, axe, CSP/console, lightbox wraparound and focus checks. No service publication records are committed.
- Fixture collision protection and finally cleanup cover all added records. Synthetic photographs now have distinct release references. Generated editorial/submission outputs are excluded from TypeScript diagnostics; disposable editorial output is ignored by Git.
- Independent source review found no blocking issues. Type check passed with zero errors/warnings/hints; mock receipt harness passed without any network send. Browser and final clean-source verification results are recorded below when available.
- Production approval gates are unchanged. The earlier GitHub connector blocker is resolved. Re-fetch main, reconcile concurrent changes and require the full GitHub checks before merging. No background continuation is scheduled.

**Final local evidence for this branch:** `npm test` — 242/242 passed (30 files); `npm run check` — zero errors/warnings/hints; `npm run format:check` — passed; `npm run build` — passed (5 pages). Isolated fixture build generated all four service compositions (10 pages total), and static HTML checks confirmed each expected gallery/hero class and noindex. Its browser phase failed before page execution: Chromium binary is absent and Playwright browser download returns HTTP 403. No browser/axe/visual PASS is claimed for this branch. Disposable fixture sources/output were removed by the runner's `finally`; the final standard build contains none of the four unapproved service routes. The first unit run overlapped generated fixtures and rejected their old duplicate synthetic release reference; the runner now assigns distinct references and the clean-source rerun passed all 242 tests. Main-preview HTTP headers and robots remain noindex; existing deployed homepage inspected in the cloud browser at its default desktop viewport only, not this unpublished patch.

### Next executable tasks after integrating the takeover PRs

- Use current GitHub CI and review state, never the historical open-PR lists, before merging eligible changes. Re-check both Cloudflare build provenances after integration.
- Extend the authenticated operator interface and audit trail only behind the documented activation prerequisites; the new core is not a functioning CRM or authenticated API.
- Continue remaining service/media experiences and cross-browser acceptance while service-copy, testimonials, booked-client retention and production approvals remain outstanding. Do not manufacture approval references or re-open completed service looks.

### Gallery fallback and retained visual evidence — takeover continuation

- Gallery tiles are real approved-image links without JavaScript or native-dialog support; ordinary clicks still open the accessible lightbox, while modified clicks preserve native browser behavior. Eight unit regressions cover enhancement/fallback behavior; seven reproduced failures on the earlier implementation. A JavaScript-disabled browser regression verifies actual image navigation and response type.
- CI now retains editorial composition PNGs as the `editorial-compositions` artifact for seven days, including failure screenshots where available. These are test evidence, not creative owner approval. No synthetic content is deployed.
- Combined local candidate (gallery, film and dormant operator changes): 277 unit tests passed; type/format and both build variants were verified before integration (see current GitHub checks for the final branch tree). Local Chromium remains unavailable, so hosted browser acceptance is mandatory.
- Main preview build `8523c8e9-78e0-4233-83cb-395fe5609a72`, version `8abc4300-64e8-4fa1-bf53-9e18ccd3782f`, independently verified successful at commit `af100d7`; main retains intake-off and no D1. Staging retained its isolated D1 and fictional intake. Later deployments must be rechecked rather than assumed.

## 10 Dec — Catering menu reconstruction (owner brochures)
- Branch `fix/catering-menu-reconstruction`. Cause: the four menu bodies in `src/content/services/hyderabadi-wedding-catering.json` were summarised prose (Salads/Breads/Beverages folded into sentences; Shahi seafood/mix platters, main course, Counters collapsed); Shahi card photo was the haleem bowl.
- Fix: bodies rewritten as `Category: item, item.` from the owner transcription (7/17, 7/20, 8/23, 10/30 = 32 categories, 90 entries); spellings preserved; one dish per line in `service-menus.css`; Shahi photo now `saffron-biryani/01-saffron-biryani-plate.jpg` (shows a biryani, listed in the menu); body cap 600 → 800 chars; home rail tagline casing aligned.
- Tests: `tests/unit/catering-menus-exact.test.ts` (independent fixture `tests/unit/fixtures-catering-menus.json`), `tests/e2e/catering-menus-render.spec.ts` (32 headings, 90 dishes, no overflow).
- Owner confirmation items (spellings kept as written): Pancko Chicken, Mulayam Luqmi, Joyzi Halwa, Zafraani vs Zaffrani, Malai/Malayi, Mulayam Naan. Arabian Champagne contents not inferred.
- Environment note: a foreign node server may hold port 4321 locally; Playwright reuses it. Use a different port or stop it.
- Shahi prominence: "Our most premium menu" label, larger title and gold rules on the Shahi card (`menu-card--premium`). Photo audit: Deccani rolls/fried chicken, Nawabi biryani (blurred menu stand in frame), Daawat grilled chicken, Shahi saffron biryani — none contradicts its menu.

### 10 Dec — Catering menu fix merged (#346, `fa63d6e`)
- CI on the PR head `6d5839a`: verify, cross-browser-layout, editorial-fixtures and Workers build all passed. Local full Playwright run: 460 passed, 48 skipped, 0 failed (local `format:check` fails on `main` too: line endings, not a regression; `npm run build:submit` needs bash env syntax on Windows).
- Main preview https://the-wedding-nest.mazharkhan-it.workers.dev/services/hyderabadi-wedding-catering/ checked after merge: Counters, Arabian Champagne, premium label and the brochure spellings present; still noindex.
- Axe (WCAG 2.2 AA) on the catering page: no violations before or after. Page-weight comparison was not rigorous (lazy images not scrolled): no performance claim.
- Before/after screenshots: before desktop not captured; before mobile shows the haleem photo and summary sentences.
- Open for owner: spelling confirmations (Pancko, Luqmi, Joyzi, Zafraani/Zaffrani, Malai/Malayi); whether to move menus to a structured data model (currently parsed text bodies, guarded by `tests/unit/catering-menus-exact.test.ts`).
