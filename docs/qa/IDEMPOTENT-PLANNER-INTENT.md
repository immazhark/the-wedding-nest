# Idempotent planner intent — 29 November 2026

From main `97e89f4` (#210). The planner saves a new draft timestamp whenever applyPlannerIntent returns a new state object. Previously a repeated already-applied occasion/service link returned a new object even when no choice or scope changed. Preserve object identity for no-op intents so revisiting an unchanged intent does not refresh draft lifetime. Legitimate new selections and scope changes still create a new state. Existing seven-day expiry, URL allowlist, contact-data exclusion, and submission protections remain unchanged.

Strict standalone TypeScript compilation and Node assertions against the exact original intent blob `90cc5ac` and candidate `1ab1f1c`, with a test double of the relevant schema/eligibility functions: original 4/8, candidate 8/8. Four no-op scenarios, new occasion/service, scope transition and empty intent checked. Repository Vitest regression added. Full application/browser execution and persisted timestamp behavior remain to be confirmed by hosted tests. No rendered visual change.

#210 merged after four exact-head gates passed. #214 hosted formatter correction pushed. #213 pending complete CI at reconciliation. No production or publication gate changes.
