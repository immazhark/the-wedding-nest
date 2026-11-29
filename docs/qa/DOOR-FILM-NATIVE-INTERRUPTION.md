# Native service-door film interruptions — 29 November 2026

The homepage service-door controller, unlike the shared film controller fixed in #211, retained its playing flag and video-layer attribute after a browser-originated pause or error. Restore the existing still photograph on native pause/error; invalidate interrupted pending requests and ignore stale pause events if playback has resumed. Existing hover/focus, visibility, reduced-motion and Save-Data behavior and actual images remain unchanged.

Strict standalone TypeScript and actual isolated Chromium (360×650, DOM fixture, stubbed media promises/paused property) executed against exact original source blob `26b2dbd`: 3/7 cases passed. Candidate `a609aa5`: 7/7. Cases normal playback, native pause, native error, pending error, stale pause, focus retry, and stale older request while a newer request is pending. This does not decode a real film or render the Astro application. Add a browser regression; prevent actual network errors from interfering with the existing simulated playback test, retaining all its assertions. Hosted format, type/build and E2E required before integration.

#216/#217 corrected-head previews both built successfully; hosted verification pending at reconciliation. No new dependency, media asset, approved creative direction or production gate change.
