# Staging D1 ledger reconciliation (A10) — 15 Dec 2026

**Status: plan only. Every remote step below needs explicit owner approval for staging. Nothing has been written to any database.**

## Evidence (read-only, 15 Dec 2026)

`wrangler d1 execute twn-enquiries-staging --env staging --remote` with a `sqlite_master` query (schema only, no customer rows) and `SELECT count(*) FROM d1_migrations`:

- `d1_migrations`: **0 rows**.
- Staging objects equal the schema of migrations **0001–0005 exactly** (tables `enquiries`, `outbox`, `operator_audit`; indexes `idx_enquiries_created_at`, `idx_outbox_pending`, `idx_outbox_claimable`, `idx_enquiries_unsuccessful_at`, `idx_operator_audit_enquiry`; trigger `outbox_freeze_email_notice`). The only text difference is whitespace in `operator_audit`.
- **0006 is not applied**: `idx_enquiries_created_at_id` and `idx_enquiries_status_created_at_id` are absent. (The 13 Dec note that 0001–0006 were applied was wrong.)
- 0007 (`notification_hold_resolution`) absent, as intended.

## Why a plain `migrations apply` is unsafe here

With an empty ledger, wrangler re-runs 0001 onward; 0002–0004 (`ALTER TABLE ... ADD COLUMN`, `CREATE TRIGGER`) fail on the existing objects. Do **not** record 0006 as applied: its indexes do not exist.

## Proposed sequence (rehearsed locally)

Rehearsal: `tests/unit/staging-ledger-rehearsal.test.ts` (in-memory SQLite, synthetic rows). It proves: plain apply fails at 0002; recording only 0001–0005 (after checking every column/trigger they add) and then applying 0006 and 0007 yields exactly the fresh-database schema with rows intact; 0006 can go alone with 0007 still gated; 0007 rolls back cleanly; a backup copy restores schema, ledger and rows.

1. **Backup point.** `npx wrangler d1 time-travel info twn-enquiries-staging --env staging` and record the bookmark (restore: `wrangler d1 time-travel restore ... --bookmark <id>`).
2. **Re-read schema** with the query above; continue only if it still matches 0001–0005.
3. **Record the verified baseline** (approval A):
   ```bash
   npx wrangler d1 execute twn-enquiries-staging --env staging --remote --command "INSERT INTO d1_migrations (name) VALUES ('0001_enquiries.sql'),('0002_outbox_leases.sql'),('0003_unsuccessful_retention.sql'),('0004_email_delivery_state.sql'),('0005_operator_audit.sql');"
   ```
   Rollback: `DELETE FROM d1_migrations WHERE name IN (...those five...)`.
4. **Apply 0006 only** (approval A, idempotent `CREATE INDEX IF NOT EXISTS`): `wrangler d1 execute ... --remote --file migrations/0006_operator_pagination_indexes.sql`, then insert `'0006_operator_pagination_indexes.sql'` into `d1_migrations`. Rollback: drop the two indexes and delete the row.
5. Check: `wrangler d1 migrations list twn-enquiries-staging --env staging --remote` must show only 0007 pending.
6. **0007 stays gated** (approval B, A04 policy): `wrangler d1 migrations apply twn-enquiries-staging --env staging --remote`. Rollback: `DROP TRIGGER notification_hold_resolution_immutable; DROP TABLE notification_hold_resolution;` and delete its ledger row (only while the table has no rows).

Production has no D1 binding; a new production database uses plain `migrations apply` on an empty database and is unaffected.
