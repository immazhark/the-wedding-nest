/**
 * A10 rehearsal (local, synthetic data only): staging D1 holds the 0001-0006 schema but an
 * empty d1_migrations ledger. Proves which ledger fix is safe before any remote write.
 */
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { afterEach, describe, expect, it } from "vitest";

const MIGRATIONS = [
  "0001_enquiries.sql",
  "0002_outbox_leases.sql",
  "0003_unsuccessful_retention.sql",
  "0004_email_delivery_state.sql",
  "0005_operator_audit.sql",
  "0006_operator_pagination_indexes.sql",
  "0007_held_resolution.sql",
];
const sql = (name: string) => readFileSync(`migrations/${name}`, "utf8");

// Same ledger table wrangler creates (staging already has it, empty).
const LEDGER = `CREATE TABLE IF NOT EXISTS d1_migrations(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT UNIQUE,
  applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
)`;

// Non-idempotent migrations: re-running any of them fails, so they must be recorded, not replayed.
const RECORD_ONLY = MIGRATIONS.slice(0, 5);

function schema(db: DatabaseSync) {
  return db
    .prepare(
      "SELECT type, name, tbl_name, sql FROM sqlite_master WHERE name NOT LIKE 'sqlite_%' AND name <> 'd1_migrations' ORDER BY type, name",
    )
    .all();
}

function stagingLike(upTo = 6) {
  const db = new DatabaseSync(":memory:");
  db.exec("PRAGMA foreign_keys = ON");
  db.exec(LEDGER);
  for (const name of MIGRATIONS.slice(0, upTo)) db.exec(sql(name));
  db.exec(`INSERT INTO enquiries (id, idempotency_key, created_at, payload_json, consent_at)
    VALUES ('e1', 'k1', '2026-12-01T00:00:00.000Z', '{"name":"Fixture"}', '2026-12-01T00:00:00.000Z')`);
  db.exec(
    `INSERT INTO outbox (id, enquiry_id, kind, created_at) VALUES ('o1', 'e1', 'operator', '2026-12-01T00:00:00.000Z')`,
  );
  return db;
}

/** The reviewed reconciliation: record 0001-0005 only after their objects are proven present. */
function recordVerifiedBaseline(db: DatabaseSync) {
  const has = (type: string, name: string) =>
    db.prepare("SELECT 1 FROM sqlite_master WHERE type = ? AND name = ?").get(type, name) !==
    undefined;
  const column = (table: string, name: string) =>
    db.prepare(`SELECT 1 FROM pragma_table_info('${table}') WHERE name = ?`).get(name) !==
    undefined;
  const proof = [
    has("table", "enquiries") && has("table", "outbox"),
    ["claim_token", "lease_until", "next_attempt_at"].every((c) => column("outbox", c)),
    column("enquiries", "unsuccessful_at"),
    ["notice_json", "notice_version", "accepted_provider_id", "held_reason"].every((c) =>
      column("outbox", c),
    ) && has("trigger", "outbox_freeze_email_notice"),
    has("table", "operator_audit"),
  ];
  if (!proof.every(Boolean)) throw new Error("Baseline schema incomplete; do not record");
  const insert = db.prepare("INSERT INTO d1_migrations (name) VALUES (?)");
  for (const name of RECORD_ONLY) insert.run(name);
}

/** What `wrangler d1 migrations apply` does: run every file not in the ledger, then record it. */
function applyPending(db: DatabaseSync, upTo = MIGRATIONS.length) {
  const applied = new Set(
    db
      .prepare("SELECT name FROM d1_migrations")
      .all()
      .map((r) => r.name),
  );
  for (const name of MIGRATIONS.slice(0, upTo)) {
    if (applied.has(name)) continue;
    db.exec(sql(name));
    db.prepare("INSERT INTO d1_migrations (name) VALUES (?)").run(name);
  }
}

const fresh = () => {
  const db = new DatabaseSync(":memory:");
  db.exec(LEDGER);
  applyPending(db);
  return db;
};

describe("A10 staging ledger rehearsal", () => {
  const dirs: string[] = [];
  afterEach(() => dirs.splice(0).forEach((d) => rmSync(d, { recursive: true, force: true })));

  it("plain migrations apply on the empty ledger fails at 0002 (why staging is blocked)", () => {
    const db = stagingLike();
    expect(() => applyPending(db)).toThrow(/duplicate column/);
  });

  it("recording only 0001-0005 lets wrangler apply 0006 and 0007 to the exact fresh schema", () => {
    const db = stagingLike();
    recordVerifiedBaseline(db);
    applyPending(db);
    expect(schema(db)).toEqual(schema(fresh()));
    expect(db.prepare("SELECT count(*) AS n FROM d1_migrations").get()).toEqual({ n: 7 });
    expect(db.prepare("SELECT count(*) AS n FROM outbox").get()).toEqual({ n: 1 });
  });

  it("the same path is safe when 0006 indexes are missing on staging", () => {
    const db = stagingLike(5);
    recordVerifiedBaseline(db);
    applyPending(db);
    expect(schema(db)).toEqual(schema(fresh()));
  });

  it("refuses to record a ledger when a baseline column is missing", () => {
    const db = stagingLike(2);
    expect(() => recordVerifiedBaseline(db)).toThrow(/incomplete/);
    expect(db.prepare("SELECT count(*) AS n FROM d1_migrations").get()).toEqual({ n: 0 });
  });

  it("0006 can be applied alone (0007 stays gated) and 0007 rolls back without touching records", () => {
    const db = stagingLike();
    recordVerifiedBaseline(db);
    applyPending(db, 6);
    const before = schema(db);
    applyPending(db);
    db.exec(
      "DROP TRIGGER notification_hold_resolution_immutable; DROP TABLE notification_hold_resolution",
    );
    db.prepare("DELETE FROM d1_migrations WHERE name = ?").run("0007_held_resolution.sql");
    expect(schema(db)).toEqual(before);
    expect(db.prepare("SELECT count(*) AS n FROM enquiries").get()).toEqual({ n: 1 });
  });

  it("a backup copy restores schema, ledger and rows exactly", () => {
    const db = stagingLike();
    const dir = mkdtempSync(join(tmpdir(), "twn-a10-"));
    dirs.push(dir);
    const file = join(dir, "backup.sqlite");
    db.exec(`VACUUM INTO '${file.replaceAll("'", "''")}'`);
    recordVerifiedBaseline(db);
    applyPending(db);
    const restored = new DatabaseSync(file);
    expect(schema(restored)).toEqual(schema(stagingLike()));
    expect(restored.prepare("SELECT count(*) AS n FROM d1_migrations").get()).toEqual({ n: 0 });
    expect(restored.prepare("SELECT id FROM enquiries").all()).toEqual([{ id: "e1" }]);
    restored.close();
  });
});
