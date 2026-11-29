# Mobile brand home link touch target — 29 November 2026

From main `ec2de4e`. The header's official 36px mobile logo is wrapped by a native link with no additional target height. Give the link a minimum 44px mobile hit area with centered inline-flex layout. Retain the official SVG, its 36px displayed height, 72px header height, navigation destination, focus and desktop rules.

Actual isolated Chromium geometry fixture: used the header's relevant flex layout, 36px logo box and official SVG viewBox proportions (placeholder rectangle, not the actual logo artwork), and a representative menu button. At 320, 360, 390 and 430 CSS px, original 8/16 checks pass; candidate 16/16. Link height 36→44px, actual hit tests at ±21px from center pass, logo height/center unchanged, menu separation and no horizontal overflow retained. This is not a rendered Astro application or real-device acceptance. Full-page regression measures the actual SVG, link, menu, hit areas and overflow; hosted verification and scoped rendered review pending.

#216 exact original preview build and editorial/cross-browser checks succeeded; hosted Format failure repaired using exact formatter output. #214 and #215 exact main Cloudflare builds succeeded. No new dependencies, asset changes, production settings or release gate changes.
