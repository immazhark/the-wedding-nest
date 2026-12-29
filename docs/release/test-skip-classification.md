# Skipped test executions — classification (CI run 50555022392, `b725d34`)

202 skipped = 46 (e2e, design-preview build) + 135 (same suite on the workerd runtime) + 21
(Firefox/WebKit layout). Every skip was mapped to its spec and project from the CI log, and to its
`test.skip` condition in source.

| Class | Count | What it is |
|---|---|---|
| Duplicate by design | 87 | Viewport or device splits. The test runs on the sibling project: mobile-only menu tests skip on desktop and vice versa. Fixed viewport matrices run once on desktop Chromium (`visual-review`, `hero-fit`, `service-door-clearance`, `hero-pin-responsive`, `catering-art-direction`). Fine-pointer door films and muted-autoplay checks run on desktop (`living-doors`, `door-film`, `home-kitchen`) |
| Environment-specific | 115 | Byte and font budget comparisons that are only valid against the local built preview, so they skip on workerd (CSS isolation ×7 specs, font inventory/resilience/source, `high-density-door-images`, visual captures). Static operator-UI fixture tests skip on workerd, where the Worker gates `/operator/`; the workerd-only fail-closed test covers that instead. The `/api/enquiry` contract only exists on workerd, so it skips on the static preview |
| Intentionally excluded | 0 | Not counted as skips: `planner-submit` and `planner-release` are routed by `testIgnore`/`testMatch` to their own builds, not skipped |
| Future feature | 0 | — |
| Launch-critical missing | 0 skipped; **1 coverage gap found and fixed** | See below |

Per job:

| Job | Duplicate | Environment |
|---|---|---|
| e2e (46) | 42 | 4: `/api/enquiry` ×2, operator fail-closed ×2 |
| workerd (135) | 27 | 108: operator UI 36, visual captures 24, fonts 20, CSS budgets 24, door image density 4 |
| cross-browser (21) | 18 | 3: operator fail-closed |

## Live run of 29 Dec 2026 (#425)

174 passed, 0 failed, 34 skipped on the live site. All 34 are "Duplicate by design" and passed on the
other project: 11 phone-menu tests skip on desktop; 23 desktop tests skip on Pixel 7 (door films 8,
opening views and shared page details 14, desktop navigation 1).

## Gap found and fixed

The site-wide suite (console errors, CSP violations, axe, overflow) ran only on the design-preview
build. A CSP-hash or script failure specific to the build that would actually publish
(`PUBLIC_SITE_RELEASED=true`) would have gone unnoticed.

Commit `8597d24` (#398) re-runs those gates on the release build for every published route
(home, planner, privacy, every service page), on desktop and mobile. Locally: 52 passed
(`npx playwright test tests/e2e/planner-release.spec.ts`).
