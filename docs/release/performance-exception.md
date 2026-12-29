# Performance exception request — home LCP (20 Dec 2026)

**Status: approved by the owner (recorded 24 Dec 2026) as a temporary exception for the website-only launch; the budget is not met and #399 stays open.** **Extended by the owner on 29 Dec 2026** with no new end date; the last measurement is 2,212 ms (production, #417). The directive budget is LCP ≤ 1.8 s. The home page does not
meet it; every other measured page does or is close.

## Measurements

Method: `.github/workflows/lighthouse.yml`, Lighthouse 12.8.2, mobile, simulated throttling
(Slow 4G, 4× CPU), 5 runs per page, median reported. The method was not changed to improve the
numbers.

| Run | Target | Home score | Home LCP | Home CLS | Planner LCP | Planner CLS |
|---|---|---|---|---|---|---|
| 50547461284 | production code `3db19d6` | 97 | 2,501 ms | 0 | 1,846 ms | 0 |
| 50555091130 | release candidate `87e73cf0` | 96 | 2,627 ms | 0 | 1,959 ms | 0.009 |
| 50555100866 | release candidate `87e73cf0` | 97 | 2,559 ms | 0 | 1,736 ms | 0.000 |

The release candidate's home LCP is 58–126 ms above today's production code. That is within the
run-to-run spread seen here (2,559 vs 2,627 on the same build). Home FCP median is 1,442 ms.

## Impact

- The first meaningful paint (FCP about 1.4 s) shows the brand header and headline. The LCP element, the hero photograph `01-stage-wide` (AVIF, eager, `fetchpriority="high"`), completes at about 2.6 s on a simulated slow phone.
- Lighthouse score stays 96–97. CLS is 0. There is no functional impact.
- Search indexing is off, so the field Core Web Vitals do not affect ranking at launch.

## Root causes (from the trace, run 50555100866)

1. **Main-thread work at 4× CPU:**
   - style and layout 790 ms;
   - script evaluation 478 ms (the home page module 739 ms total; GSAP ScrollTrigger 171 ms);
   - HTML and CSS parse 458 ms.

   The simulated LCP waits on this.
2. **Two render-blocking stylesheets:** `BaseLayout.css` (12.3 kB) and `index.css` (4.5 kB). Lighthouse estimates only about **30 ms** saving from removing them, so inlining them is not worth its CSP and caching cost.
3. **The image itself is not the bottleneck.** The observed LCP subparts are small: TTFB 135 ms, load delay 118 ms, load 53 ms, render delay 42 ms.

An earlier note blamed the Grand Entrance reveal. The trace does not support that, and it was
corrected in `docs/progress.md`.

## Why no fix in this session

The remaining cost is the home page's motion and layout work: the GSAP entrance and the layered
editorial layout. Cutting it means changing the visual identity, which this directive excludes
without evidence it is low-risk. No low-risk, evidence-backed fix of meaningful size was found.

## Remediation plan (follow-up, after launch)

1. Defer the ScrollTrigger import and the home page module until after the LCP image has painted (`requestIdleCallback`, or the first `load` event).
2. Reduce style recalculation on the hero: audit `will-change` and layered pseudo-elements, and use `content-visibility: auto` for the below-fold sections.
3. Re-measure with the same workflow, 5 runs, and compare medians against this table.

## Risk of accepting

Low. It is a lab metric on a simulated slow device, and the site keeps a 96–97 score with no
layout shift. The main risk is perception on slow phones, where the hero photo appears about
1 s after the headline.

## Acceptance criteria for closing the exception

The home median LCP is ≤ 1.8 s in a 5-run `lighthouse.yml` run on the production origin, with no
regression in planner LCP, CLS (≤ 0.01) or the visual identity (owner review).

## Owner decision needed

"Accept the home LCP exception for the website-only launch, with the follow-up above: yes / no."
