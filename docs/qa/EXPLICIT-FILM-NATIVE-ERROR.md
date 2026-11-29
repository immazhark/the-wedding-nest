# User-initiated film native error recovery — 29 November 2026

From main `d43b7c0` (#218). The homepage's two explicit wedding films previously restored the large Play button only after rejection of the initial play promise. An independent native media error after playback began (or while it was pending) left the native controls visible with no large retry action. Restore the existing retry affordance on error, invalidate stale play rejections, reload an errored media resource only on explicit retry, and restore focus only when it still belongs to the failed player. Ordinary native pause, accessible descriptions, approved photographs, native no-JS controls and preload policy remain unchanged.

Prior interrupted execution reported strict standalone TypeScript compilation and an isolated Chromium media-event fixture (original 2/6, revised 6/6; no real media decoding or full Astro render). Added a full-page Playwright regression with controlled media events. Hosted verification and actual rendered film acceptance remain pending. Do not treat isolated evidence as full-site acceptance.

#216/#218 exact-head gates passed and both merged; #216/#217/#218 main Cloudflare builds confirmed successful. No dependency, content, release configuration or production gate change.
