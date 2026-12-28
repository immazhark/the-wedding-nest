# Operations runbook (V3-11, prepared 13 Dec 2026)

Preparation only. Nothing here is activated, no service is purchased, and no command below was run against a real database. Commands marked **verify** must be checked with `--help` or the cited page before first use. Live intake, remote migrations and deletion stay owner-gated ([launch-decisions](launch-decisions.md)).

## 1. Environment isolation

| | Staging (`--env staging`) | Production (default env) |
| --- | --- | --- |
| Worker | `the-wedding-nest-staging` | `the-wedding-nest` |
| Database | `twn-enquiries-staging` (fictional data only) | none bound; intake off |
| `ENQUIRIES_ENABLED` | `true` | `false` |
| Intake origin | exact staging origin | `https://theweddingnest.in` only, plus a rate-limit binding (see launch-decisions, V3-03) |

Never copy staging data into production or production data into staging. Staging authorisation never covers production.

## 2. Variable and secret names (values never in the repository or chat)

Worker: `ENQUIRIES_ENABLED`, `ALLOWED_ORIGINS`, `TURNSTILE_SECRET` (secret), `DB` (D1 binding), `ENQUIRY_RATE_LIMITER` (rate-limit binding, production), `OPERATOR_ACCESS_TEAM_DOMAIN`, `OPERATOR_ACCESS_AUD`, `OPERATOR_EMAILS`, `OPERATOR_HELD_RESOLUTION_ENABLED`, `OPERATOR_HELD_RESOLVERS`. Email names: [email-notifications](email-notifications.md). Fail closed: a missing or malformed value must produce `503 not_configured` or a 404, never an open path.

## 3. Database backup (D1 Time Travel and export)

- Point-in-time recovery: D1 Time Travel restores to any minute within 7 days (Free) or 30 days (Paid). Bookmarks outside the window cannot be used. Source: developers.cloudflare.com/d1/reference/time-travel.
- Before any migration or retention change: `npx wrangler d1 time-travel info <DB>` and record the bookmark; then take a file export: `npx wrangler d1 export <DB> --remote --output <path outside the repository>`. An export holds personal data: store it encrypted, never commit it, delete it after the check.
- Retention window length depends on the account plan: **UNVERIFIED** for this account.

## 4. Disposable restore test (run on staging data only)

1. Export staging: `npx wrangler d1 export twn-enquiries-staging --remote --output <tmp>/staging.sql`.
2. Create an empty local SQLite database and load the file (`sqlite3 <tmp>/restore.db < <tmp>/staging.sql`), or import into a throwaway remote D1 database that is deleted afterwards.
3. Check: migrations 0001 to 0006 tables exist; row counts match the source; `PRAGMA foreign_key_check;` returns no rows; `PRAGMA integrity_check;` returns `ok`.
4. Delete the temporary files and any throwaway database. Record date, row counts and result in `docs/progress.md`.

Time Travel restores in place (it overwrites the live database), so rehearse it only on staging, and only after taking an export.

## 5. Deployment rollback

- Code: `npx wrangler rollback [version-id]` (command confirmed present in the installed Wrangler; **verify** flags with `--help`). Rolls the Worker to an earlier version; it does not undo database migrations or change secrets.
- Prefer a revert PR through the normal CI path when the problem is not an outage. Never push to `main` directly.
- Database: restore with Time Travel only for data damage, after export and owner approval.
- After any rollback: run the staging verification workflow, confirm `noindex` headers, and confirm `/api/enquiry` fails closed if intake should be off.

## 6. Notification recovery

Delivery state lives in the `outbox` table: held rows carry `held_reason`; operators review them at `/operator/`. Held-resolution (migration 0007) is dormant until the owner applies it and allowlists resolvers. A provider acceptance reference is not proof of inbox delivery. Never replay a held notification automatically; events older than 23 hours are refused by design. Rotate the email key by replacing the Worker secret, never through chat.

## 7. Alerts and observability

Worker observability is enabled in `wrangler.jsonc`. Application logs carry fixed event and outcome codes only (no payloads, emails, tokens or enquiry IDs). Provider request-log retention and access are separate settings and are **UNVERIFIED** (read them back in the Cloudflare dashboard before live intake). No alert rules exist yet. Minimum set for the owner to create in Cloudflare notifications (no paid add-on assumed; confirm plan): elevated Worker error rate, D1 error rate, deployment failure. Check the operator delivery overview weekly for held or old pending rows.

### Reading HTTP 5xx in Cloudflare analytics

Always split 5xx by status code, host and path before calling it a fault. A total alone does not separate refusals from failures.

| Row | Log `outcome` | Meaning | Action |
| --- | --- | --- | --- |
| `POST /api/enquiry`, 503, intake off | `enquiries_disabled` | Expected refusal. Our own smoke test makes one per run | None. Do not change the status to improve the numbers |
| `/api/enquiry`, 503, intake on | `not_configured` or `*_unavailable` | Unexpected | Investigate |
| `/api/enquiry`, 500 | `internal_error` | Application failure | Reproduce with a failing test, then fix |
| Any host, 530 | none (Cloudflare edge; the Worker did not answer) | DNS or routing error | Check the hostname and hour against DNS changes |
| Any other 5xx | varies | Unexpected | Investigate |

## 8. Data minimisation

Store only what the enquiry form collects; unsuccessful enquiries are deleted 90 days after disposition by a future owner-approved job ([privacy-retention](privacy-retention.md)). Deletion is not active. No analytics or third-party tracking scripts are used on the site.
