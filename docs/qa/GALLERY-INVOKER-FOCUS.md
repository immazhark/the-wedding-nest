# Gallery invoker focus restoration — 30 November 2026

The native dialog can restore focus to a previously focused, unrelated element if a photograph link is activated without receiving focus first. Preserve the original invoking tile even when the user browses other photographs. On close, restore focus only if that tile still exists and the dialog has not already reopened. Native Escape, link fallback, styling and approved photos remain unchanged.

W3C [ARIA APG modal dialog guidance](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/) specifies return to the invoker unless it no longer exists or the workflow calls for another destination.

Exact original controller blob 36443f0a19b4b99b152e542e852de9c694ea7448 compiled with TypeScript 5.8.3 (strict, noUncheckedIndexedAccess, ES2022). Chromium 144, 360×650 isolated DOM fixture with fictional placeholder images: original 3/7, candidate 7/7. Assertions cover Escape, Close button, backdrop activation, ordinary keyboard activation, removed invoker native fallback, immediate reopen modal focus and final return to new invoker. Inspected actual before/after fixture screenshots: focus moved from unrelated button to intended tile. Candidate blob 086558311f12c5609b5e6e48404964108068157d. Permanent editorial Playwright regression added. This is not a full Astro render or physical-device/assistive-technology acceptance; hosted checks remain required.

No dependencies, media, public content, production or release gates changed. Local full repository checkout remains blocked by GitHub DNS. #256 and #257 remain verification-dependent; #64 remains held. Constitution and stricter project rules preserved.
