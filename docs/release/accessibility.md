# Accessibility findings — release candidate (20 Dec 2026)

Tools: axe-core via Playwright (Chromium), emulated viewports and emulated reduced motion.
**Not performed for this record:** testing on physical devices or with a real screen reader.
**Since then (29 Dec):** the owner passed VoiceOver on an iPhone 14 and TalkBack on a Pixel 7 Pro
([register](../launch-decisions.md), ACC-UI-03). NVDA has not been tested.

## Colour contrast

axe `color-contrast` (WCAG AA) on the review URL, at 390 px and 1280 px:

| Route | AA failures | Needs review (axe could not decide) |
|---|---|---|
| `/` | 0 / 0 | 95 / 100 (text over gradient or pattern 70–73, pseudo-element content 19–20, text over image 6–7) |
| `/plan-your-event/` | 0 / 0 | 25 / 37 (gradient or pattern) |
| `/privacy/` | 0 / 0 | 28 / 32 |
| `/services/hyderabadi-wedding-catering/` | 0 / 0 | 199 / 203 (gradient or pattern; 4 icon glyphs) |
| 404 | 0 / 0 | 28 / 32 |

**Verdict:** no real contrast failures.

- **"Needs review" nodes are not failures.** axe cannot compute a ratio over the diamond-lattice paper pattern, gradients or photographs. The lattice is a faint line over paper, and text there uses the ink and muted tokens, which pass on plain paper. Hero text over the photo sits on a dark scrim (see the [screenshots](screenshots/)). These nodes were not measured one by one.
- **The design-hook flags are false positives.** They were raised on `dist-*` output, are identical across build variants and predate this work. Nothing measured on the rendered page confirms them.
- **One real defect was found and fixed in #398.** `.btn-solid` labels (Continue, WhatsApp) inherited the ink colour on an ink background, so they were invisible on the live preview. Fixed with `color: var(--color-paper)`; guarded by `tests/e2e/button-legibility.spec.ts`.

## Keyboard, focus, naming, motion, screen-reader semantics

| Check | Result | Evidence |
|---|---|---|
| Full axe WCAG 2.2 AA (names, labels, landmarks, ARIA) | 0 serious or critical issues on every released route, desktop and mobile | release gates in `tests/e2e/planner-release.spec.ts` (`8597d24`) |
| Keyboard planner completion | Pass | Tab and Enter through four steps to the hand-off (`planner-release.spec.ts`) |
| Mobile menu | Pass | Opens, moves focus into the navigation, closes on Escape and returns focus (`site.spec.ts`) |
| Skip link | Present | "Skip to content" (`src/layouts/BaseLayout.astro`) |
| Focus indicator | Present | `:focus-visible` styles for light and dark surfaces (`src/styles/global.css`) |
| Reduced motion | Respected | 5 `prefers-reduced-motion` blocks in the global CSS; 28 e2e specs run under emulated reduce |
| Status announcements | Present | Planner progress and step status use `aria-live="polite"` (3 regions) |
| No-JS fallback | Pass | `navigation-fallback.spec.ts`: works with modules and the header script removed |
