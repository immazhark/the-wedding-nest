# Hospitality service image encoding — 29 November 2026

The exact-head hosted responsive-review artifact 15317772876 for PR #220 includes the original guest-hospitality door photograph (`01-long-banquet-table`): 44,731 encoded bytes in desktop Chromium at 1280×720, DPR 1, and 78,526 in mobile Chromium at 412×839, DPR 2.625. These are actual Resource Timing entries, not estimates. The current default encoding fails the new 20% reduction threshold (35,784 and 62,820 bytes respectively).

Apply the already-used quality 38 encoding treatment only to the homepage hospitality door. Preserve its approved source photograph, crop, width ladder, AVIF/WebP formats, lazy loading, labels and layout. Add a dedicated assertion requiring a decoded selected image, one measurable request and at least 20% lower encoded bytes on both existing profiles. Do not weaken existing decor or transport assertions. Candidate results are unverified until hosted CI and actual before/after visual review; revise or reject if image quality is compromised. This does not certify full startup budgets, physical devices or CWV.

No new asset, content approval, dependency, runtime setting, production activation or provider configuration.

## Recovered candidate measurements

The later successful PR #238 exact-head run 46292894500 responsive-review artifact 15323107465 contains the integrated hospitality image measurements: 27,408 desktop encoded bytes and 47,334 mobile encoded bytes (same 1280×720 DPR 1 and 412×839 DPR 2.625 profiles). The reductions from the documented original are 38.7% and 39.7%. These are Resource Timing payloads, not estimates from screenshots. PR #230 was already integrated after hosted regression and before/after visual acceptance; no additional hospitality code change.
