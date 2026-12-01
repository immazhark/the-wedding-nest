import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { describe, expect, it } from "vitest";
import {
  InvalidHeldResolution,
  readHeldResolution,
  recordHeldResolution,
} from "../../src/worker/held-resolution";
import type { D1Like, D1PreparedLike } from "../../src/worker/types";

const EVENT = "bbbbbbbb-cccc-4ddd-8eee-ffffffffffff";
const CREATED = "2026-11-24T12:00:00.000Z";
const NOW = "2026-12-01T12:00:00.000Z";
const OPERATOR = "operator@example.test";
const review = {
  eventId: EVENT,
  createdAt: CREATED,
  attempts: 8,
  reason: "provider",
  disposition: "closed_without_replay",
};

function setup() {
  const db = new DatabaseSync(":memory:");
  db.exec("PRAGMA foreign_keys = ON");
  for (const file of [
    "0001_enquiries.sql",
    "0002_outbox_leases.sql",
    "0004_email_delivery_state.sql",
    "0007_held_resolution.sql",
  ]) {
    db.exec(readFileSync(`migrations/${file}`, "utf8"));
  }
  db.prepare(
    "INSERT INTO enquiries (id, idempotency_key, created_at, payload_json, consent_at) VALUES ('e', 'k', ?1, '{}', ?1)",
  ).run(CREATED);
  db.prepare(
    "INSERT INTO outbox (id, enquiry_id, kind, created_at, attempts, held_reason, notice_json, notice_version) " +
      "VALUES (?1, 'e', 'enquiry.created', ?2, 8, 'provider', '{}', 1)",
  ).run(EVENT, CREATED);
  const d1: D1Like = {
    prepare(sql) {
      let args: unknown[] = [];
      const statement: D1PreparedLike = {
        bind(...values) {
          args = values;
          return statement;
        },
        async first<T>() {
          return (db.prepare(sql).get(...(args as never[])) ?? null) as T | null;
        },
        async run() {
          return { meta: { changes: Number(db.prepare(sql).run(...(args as never[])).changes) } };
        },
      };
      return statement;
    },
    async batch() {
      throw new Error("Resolution must use a single atomic statement");
    },
  };
  return { db, d1 };
}

describe("dormant held delivery resolution record", () => {
  it("records an explicit disposition without mutating the frozen event or delivery state", async () => {
    const { db, d1 } = setup();
    const before = db.prepare("SELECT * FROM outbox").get();
    expect(await readHeldResolution(d1, EVENT)).toBeNull();
    expect(await recordHeldResolution(d1, review, OPERATOR, NOW)).toEqual({
      status: "recorded",
    });
    expect(await readHeldResolution(d1, EVENT)).toEqual({
      disposition: "closed_without_replay",
      resolvedAt: NOW,
    });
    expect(db.prepare("SELECT * FROM outbox").get()).toEqual(before);
    expect(
      db.prepare("SELECT operator, reviewed_reason FROM notification_hold_resolution").get(),
    ).toEqual({ operator: OPERATOR, reviewed_reason: "provider" });
  });

  it("rejects a duplicate or conflicting disposition instead of overwriting it", async () => {
    const { db, d1 } = setup();
    await recordHeldResolution(d1, review, OPERATOR, NOW);
    expect(
      await recordHeldResolution(
        d1,
        { ...review, disposition: "handled_manually" },
        OPERATOR,
        NOW,
      ),
    ).toEqual({ status: "conflict" });
    expect(db.prepare("SELECT COUNT(*) AS n FROM notification_hold_resolution").get()).toEqual({
      n: 1,
    });
    expect(() => db.prepare("UPDATE notification_hold_resolution SET operator = 'x'").run()).toThrow();
  });

  it("matches the current hold reason, creation time and reviewed attempts", async () => {
    const { d1 } = setup();
    for (const stale of [
      { ...review, attempts: 7 },
      { ...review, reason: "invalid_event" },
      { ...review, createdAt: "2026-11-23T12:00:00.000Z" },
    ]) {
      expect(await recordHeldResolution(d1, stale, OPERATOR, NOW)).toEqual({
        status: "conflict",
      });
    }
    expect(await readHeldResolution(d1, EVENT)).toBeNull();
  });

  it("never records a ready or accepted event, including inconsistent provider acceptance", async () => {
    const { db, d1 } = setup();
    db.prepare("UPDATE outbox SET held_reason = NULL, attempts = 1").run();
    expect(await recordHeldResolution(d1, { ...review, attempts: 1 }, OPERATOR, NOW)).toEqual({
      status: "conflict",
    });
    db.prepare("UPDATE outbox SET held_reason = 'provider', attempts = 8, accepted_provider_id = 'ref'").run();
    expect(await recordHeldResolution(d1, review, OPERATOR, NOW)).toEqual({
      status: "conflict",
    });
  });

  it.each(["2026-12-01T12:01:00.000Z", "2026-02-30T12:00:00.000Z", "invalid"])(
    "rejects a live or invalid stored lease (%s)",
    async (lease) => {
      const { db, d1 } = setup();
      db.prepare("UPDATE outbox SET lease_until = ?").run(lease);
      expect(await recordHeldResolution(d1, review, OPERATOR, NOW)).toEqual({
        status: "conflict",
      });
    },
  );

  it("records an expired final-attempt hold without reopening its lease", async () => {
    const { db, d1 } = setup();
    db.prepare("UPDATE outbox SET held_reason = NULL, lease_until = ?").run(CREATED);
    expect(
      await recordHeldResolution(
        d1,
        { ...review, reason: "attempts_exhausted", disposition: "handled_manually" },
        OPERATOR,
        NOW,
      ),
    ).toEqual({ status: "recorded" });
    expect(db.prepare("SELECT attempts, lease_until, delivered_at FROM outbox").get()).toEqual({
      attempts: 8,
      lease_until: CREATED,
      delivered_at: null,
    });
  });

  it("rejects malformed requests before storage", async () => {
    const { d1 } = setup();
    for (const invalid of [
      null,
      { ...review, disposition: "replay" },
      { ...review, attempts: -1 },
      { ...review, eventId: "not-a-uuid" },
      { ...review, operator: OPERATOR },
      { ...review, createdAt: "2026-12-02T00:00:00.000Z" },
    ]) {
      await expect(recordHeldResolution(d1, invalid, OPERATOR, NOW)).rejects.toBeInstanceOf(
        InvalidHeldResolution,
      );
    }
    await expect(recordHeldResolution(d1, review, "", NOW)).rejects.toBeInstanceOf(
      InvalidHeldResolution,
    );
    expect(await readHeldResolution(d1, EVENT)).toBeNull();
  });

  it("reports an uncertain write without replay and allows an authoritative read-back", async () => {
    const { d1 } = setup();
    const uncertain: D1Like = {
      ...d1,
      prepare(sql) {
        const original = d1.prepare(sql);
        const wrapped: D1PreparedLike = {
          bind(...values) {
            original.bind(...values);
            return wrapped;
          },
          first: <T>() => original.first<T>(),
          async run() {
            await original.run();
            throw new Error("acknowledgement lost");
          },
        };
        return wrapped;
      },
    };
    expect(await recordHeldResolution(uncertain, review, OPERATOR, NOW)).toEqual({
      status: "unconfirmed",
    });
    expect(await readHeldResolution(d1, EVENT)).toEqual({
      disposition: "closed_without_replay",
      resolvedAt: NOW,
    });
  });

  it("cascades the linkable review record only when an authorised enquiry deletion occurs", async () => {
    const { db, d1 } = setup();
    await recordHeldResolution(d1, review, OPERATOR, NOW);
    expect(db.prepare("SELECT delivered_at FROM outbox").get()).toEqual({ delivered_at: null });
    db.prepare("DELETE FROM enquiries").run();
    expect(await readHeldResolution(d1, EVENT)).toBeNull();
  });
});
