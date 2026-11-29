# Branded text selection contrast — 29 November 2026

Independent phase from main `839756f` (#212). The existing ::selection colors are brass (#a8865a) and paper (#fbf8f2), yielding 3.18:1 contrast, below the normal-text 4.5:1 target. Keep the brass background and use the existing ink token (#1d1a16), yielding 5.14:1. No change to unselected typography, brand palette, content or layout.

Actual Chromium isolated CSS/markup fixture at 360px: computed RGB values and relative-luminance contrast measured before and after; original failed the 4.5:1 threshold, candidate passed. Candidate selection screenshot inspected on ivory and kohl surfaces. Fixture uses fallback Georgia and is not a built Astro page or physical-device certification. Add a full-page Playwright regression on actual homepage heading/footer selection computed colors. Hosted verification pending.

#212 exact main Cloudflare build succeeded; #210 and #213 exact-head preview builds succeeded and hosted CI remains pending at initial reconciliation. Font asset optimization remains blocked by unavailable exact binaries; #64 held. No dependencies, production or publication changes.
