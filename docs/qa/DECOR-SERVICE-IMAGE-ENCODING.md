# Décor service image encoding experiment — 29 November 2026

Independent phase from main `6746428`. Actual baseline from responsive-review artifact 15301484855, run 46241866346, exact head `e3461b1`: the décor door's approved marigold/jasmine photograph has 112,456 encoded bytes at 1280×720 DPR1 and 209,385 encoded bytes at 412×839 DPR2.625. It is the largest measured mobile service photograph. Change only the décor door Picture's encoding quality to 48. Preserve the source, width ladder, sizes, crop, lazy loading, alternative-text semantics, palette and all other photographs.

Add a targeted browser regression that scrolls the existing décor photograph into view, waits for decoding, requires a real nonzero resource payload and enforces at least 20% reduction against each measured baseline (desktop ≤89,964 bytes; mobile ≤167,508 bytes). These are scoped regression targets, not universal image budgets or field measurements. Baseline values fail the new limits. Candidate actual bytes are unverified. Do not merge without exact-head checks and full-resolution before/after visual inspection of the décor door at mobile and desktop widths. The original mobile hero crop softness is a separate issue.

Local browser HTTP access was blocked by administrator policy; the previous synthetic responsive-image selection experiment was inconclusive. No local candidate encode or visual result claimed. No dependency, approval, publication or release-gate change. The existing strict hero-image tests remain intact.

## Hosted measurement and second candidate

Exact formatted head `d0d17da`, CI run 46244585964: 378 unit tests passed; browser suite 320 passed, 40 skipped, two failed. Quality 48 delivered 99,985 desktop bytes and 187,176 mobile bytes, missing the 89,964/167,508 byte limits on both viewports. Reduce only this image's quality to 38 as a new experimental candidate. No measured candidate savings or visual quality claim yet. The same 20% limits and mobile/desktop visual acceptance gate remain mandatory; if either fails, do not integrate. No change to source photograph or art direction.
