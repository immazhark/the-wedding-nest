# Held-notification resolution review — 1 December 2026

**Proposed administrative policy and dormant source, not approved for live use.** Requires integration of explicit hold guards in #299, independent source/CI review, schema/authority/lifecycle approval and isolated staging acceptance. Neither this record nor a green build enables delivery, retention, or a new endpoint.

## Proposed contract

- A held event is already ineligible for automated delivery. An authorized operator may record exactly one administrative disposition: `closed_without_replay` (close the investigation without scheduling another notification) or `handled_manually` (operator attests the matter was handled independently). Neither means provider acceptance, inbox receipt or a successful external send.
- The immutable resolution row records the event reference, original creation time, reviewed attempt count and normalized reason, disposition, server timestamp and verified operator identity. The conditional INSERT matches the reviewed event, rejects active/malformed leases, accepted or non-held events, stale state and duplicate dispositions. Unknown reason or invalid creation clock needs separate investigation. It never resets an attempt, lease, original timestamp, key, payload, hold reason or provider status.
- An uncertain write returns `unconfirmed`. Read the authoritative disposition once and show the actual result or unavailable state. Do not retry an uncertain write or infer delivery from the disposition.
- The proposed row contains linkable operational identifiers; it is not anonymous. It cascades with an independently authorised outbox/enquiry deletion. This proposed lifecycle does not modify `operator_audit` or establish an approved audit-retention policy. The existing pending-delivery exclusion remains unchanged, even after an administrative disposition. No free-text, customer details, recipient, provider ID, provider response or tokens are stored here.
- A later separately reviewed, default-off operator route/UI must authenticate with the existing Access JWT and allowlist, require explicit resolution authority, same-origin JSON, strict bounded body/deadline, validated fields and no-store responses. The operator and time come from trusted server context, never the request body. A confirmation must show the reviewed reference/reason and explain no replay, no inbox confirmation and no retention release. Unauthorized, conflict, unavailable and lost-ack states require browser/runtime acceptance. No such route or UI is introduced by this PR.

The new migration is source-only. Do not apply it to staging or production until approved. No provider credentials, calls, live data, scheduling, deletion endpoint or deployment configuration are introduced.

## Evidence and limits

An isolated Python SQLite reproduction of the proposed INSERT and schema checked nine cases: live lease, malformed calendar lease, malformed text lease, stale attempts, stale reason, one successful insert, duplicate conflict, unchanged outbox, and cascade on fictional parent deletion. Nine passed. The baseline lacked a resolution table. This is an isolated SQL reproduction, not a full D1 or repository test result. Repository regressions exercise the committed schema and TypeScript API with Node SQLite. Exact head `7dc2e4431ff2202eeb86f552518aab313d117fbb` passed all three hosted jobs (run 46664737932), including all 11 held-resolution unit cases, and Cloudflare preview build `4e44fa2e-d56f-4806-93b8-a1f5572d1a97`. #299 subsequently merged as `c13be5ac310128c51594741974d4cbacf546c1d0`. A new isolated workerd test uses the actual migration statements and checks competing dispositions, immutable triggers, unchanged outbox state and fictional parent cascade; its exact-head verification is pending. No deployed staging transaction acceptance or lifecycle approval is established.

## Delivery overview measurement (independent source experiment)

The exact current `readDeliveryOverview()` aggregate SQL was tested with fictional in-memory SQLite 3.46.1 rows and the equivalent existing outbox columns/indexes. State distribution: 50% accepted, 10% unconfirmed, 20% held, 10% leased, 10% retry. Each scenario used three warmups and 15 timed reads, one process, no network. Results:

| Rows | Median | Maximum of 15 (nearest-rank p95) |
| ---: | ---: | ---: |
| 1,000 | 0.362 ms | 0.411 ms |
| 10,000 | 3.560 ms | 4.219 ms |
| 100,000 | 39.691 ms | 43.093 ms |

All returned the expected six-state counts; EXPLAIN QUERY PLAN reported SCAN outbox. The volumes are synthetic scenarios, not actual enquiry counts. Local SQLite time is not D1 latency, rows-read billing or production cost. Preserve the current query for now rather than introduce a speculative summary/cache/index. Measure isolated D1 at agreed realistic volumes and request cadence before an architecture change.

## Owner review before activation

Approve or revise the proposed administrative dispositions, who may authorize them, and the linkable record lifecycle. Separately settle pending-delivery, booked-client, audit and provider-log retention; agree how to verify provider acceptance/receipt and manual follow-up. Do not re-request the already approved 90-day unsuccessful clock. The next engineering step after schema/core acceptance is a fictional authenticated UI/API review behind a default-off configuration, not live activation.

## Default-off API candidate (stacked on #300)

The candidate adds `GET` and `POST /api/operator/delivery-held/:eventId/resolution` inside the existing verified operator route. It requires both exact `OPERATOR_HELD_RESOLUTION_ENABLED=true` and an explicit separate resolver email allowlist (`OPERATOR_HELD_RESOLVERS`); the normal Access JWT and operator allowlist must pass first. No binding or identity is installed, and missing/disabled/unauthorised resolution capability responds 404 before touching storage. These names and the separate authority model are proposed implementation choices, not owner-approved authority. The API is not exposed through the UI in this phase.

A same-origin JSON POST accepts exactly the reviewed creation time, attempt count, reason and disposition; the event reference is from the path, actor from verified authentication and timestamp from the server. Body is bounded at 1 KiB and the existing 10-second deadline. Responses contain no provider or customer data, actor or claim token. GET returns only resolution disposition and recorded time (or null); a storage failure is 503, never false absence. Conflicts return 409; an uncertain write returns 503 `resolution_unconfirmed` with no automatic retry. A future client must re-read once, never silently retry or assert receipt. The existing metadata listing stays read-only.

The parent exact head 25a4ac2 passed CI 46670587541 and preview 552af0ea-0d28-43ed-a1c1-6318e283f226, including 510 unit cases and the isolated workerd resolution test. This new stacked candidate requires independent exact-head verification. No activation, schema execution, staging acceptance, deployment promotion, provider call or retention change. Do not merge before the #300 prerequisite and separate authority/lifecycle review.

## Default-off operator UI candidate (stacked on #302)

The held-list response advertises `resolutionEnabled: true` only when the exact same server-side authority check as the resolution endpoint succeeds. No per-event requests on list load; disabled and ordinary operators retain the read-only list. Unknown hold reasons and invalid event clocks do not offer a disposition action. An explicit review reads the authoritative current disposition before exposing choices; failed reads never display an empty/eligible state. The two proposed choices require a native confirmation naming the reviewed event and reason, explaining no send, replay, receipt or retention release.

After one explicit POST, even a success acknowledgement is reconciled by one separate GET; missing, malformed or unavailable read-back never becomes success. A per-page-session attempt guard prevents accidental repeats even after list refresh; the operator can recheck status without a write. This guard is deliberately conservative and not a durable distributed lock; the database conditional insert remains authoritative. Existing focus, textContent-only rendering, request deadlines and mobile controls are preserved. No approved resolver configuration is installed. New browser regressions cover default-off behavior, failed read, explicit confirmation/dismissal, uncertain acknowledgement, authoritative state and refresh without a duplicate write; a route regression checks the capability boundary. Hosted CI and rendered acceptance are pending. No local application test pass is claimed. This phase remains subordinate to the #300/#302 and owner authority/lifecycle gates.
