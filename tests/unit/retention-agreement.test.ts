/** V3-05: the SQL cutoff in privacy.ts and the pure policy must never drift (fictional data, in-memory SQLite). */
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { describe, expect, it } from "vitest";
import {
  UNSUCCESSFUL_RETENTION_DAYS,
  deleteExpiredUnsuccessfulEnquiries,
  previewUnsuccessfulRetention,
} from "../../src/worker/privacy";
import { RETENTION, isRetentionDue } from "../../src/worker/retention-policy";
import type { D1Like, D1PreparedLike } from "../../src/worker/types";

function setup() {
  const db = new DatabaseSync(":memory:");
  db.exec("PRAGMA foreign_keys = ON");
  for (const m of [
    "0001_enquiries",
    "0002_outbox_leases",
    "0003_unsuccessful_retention",
    "0004_email_delivery_state",
  ])
    db.exec(readFileSync(`migrations/${m}.sql`, "utf8"));
  const prepare = (sql: string): D1PreparedLike => {
    let a: unknown[] = [];
    const s = {
      bind(...v: unknown[]) {
        a = v;
        return s;
      },
      async first<T>() {
        return (db.prepare(sql).get(...(a as never[])) ?? null) as T | null;
      },
      async run() {
        return { meta: { changes: Number(db.prepare(sql).run(...(a as never[])).changes) } };
      },
    };
    return s as unknown as D1PreparedLike;
  };
  const d1 = { prepare } as unknown as D1Like;
  const add = (id: string, at: string, outbox?: string) => {
    db.prepare(
      "INSERT INTO enquiries (id,idempotency_key,created_at,payload_json,consent_at,status,unsuccessful_at) VALUES (?1,?1,'2026-01-01T00:00:00.000Z','{}','2026-01-01T00:00:00.000Z','unsuccessful',?2)",
    ).run(id, at);
    if (outbox)
      db.exec(
        `INSERT INTO outbox (id,enquiry_id,kind,created_at,${outbox}) VALUES ('o-${id}','${id}','email','2026-01-01T00:00:00.000Z',${outbox === "delivered_at" ? "'2026-01-02T00:00:00.000Z'" : "'provider'"})`,
      );
  };
  return { db, d1, add };
}

const START = "2026-02-01T00:00:00.000Z";
const iso = (ms: number) => new Date(Date.parse(START) + ms).toISOString();
const EXPIRY = RETENTION.unsuccessful.days * 86_400_000;

describe("SQL cutoff and pure policy agree", () => {
  it("use the same day count", () =>
    expect(UNSUCCESSFUL_RETENTION_DAYS).toBe(RETENTION.unsuccessful.days));

  it.each([-1, 0, 1])("boundary offset %i ms", async (off) => {
    const { d1, add } = setup();
    add("a", START);
    const now = iso(EXPIRY + off);
    const preview = await previewUnsuccessfulRetention(d1, now);
    expect(preview.eligibleCount === 1).toBe(
      isRetentionDue({ kind: "unsuccessful", unsuccessfulAt: START }, new Date(now)),
    );
    expect(await deleteExpiredUnsuccessfulEnquiries(d1, now)).toBe(preview.eligibleCount);
  });

  it("an enquiry with unconfirmed or held delivery is counted as pending and never deleted", async () => {
    const { db, d1, add } = setup();
    add("held", START, "held_reason"); // delivered_at NULL
    add("unconfirmed", START, "delivered_at"); // delivered but no provider id
    const now = iso(EXPIRY + 1);
    expect(await previewUnsuccessfulRetention(d1, now)).toEqual({
      eligibleCount: 0,
      pendingDeliveryCount: 2,
    });
    expect(await deleteExpiredUnsuccessfulEnquiries(d1, now)).toBe(0);
    expect(db.prepare("SELECT COUNT(*) c FROM enquiries").get()).toEqual({ c: 2 });
  });

  it("deleting an eligible enquiry cascades its finished outbox row", async () => {
    const { db, d1, add } = setup();
    add("done", START, "delivered_at");
    db.exec("UPDATE outbox SET accepted_provider_id='p'");
    expect(await deleteExpiredUnsuccessfulEnquiries(d1, iso(EXPIRY))).toBe(1);
    expect(db.prepare("SELECT COUNT(*) c FROM outbox").get()).toEqual({ c: 0 });
  });
});
