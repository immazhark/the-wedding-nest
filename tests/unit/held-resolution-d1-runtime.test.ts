import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it } from "vitest";
import { getPlatformProxy } from "wrangler";
import { readHeldResolution, recordHeldResolution } from "../../src/worker/held-resolution";
import type { D1Like } from "../../src/worker/types";

const ID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const EVENT = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const CREATED = "2026-11-25T09:00:00.000Z";
const NOW = "2026-11-26T10:00:00.000Z";
const ACTOR = "fixture@example.invalid";

it("records exactly one no-replay disposition through isolated workerd D1", async () => {
  // Generated test-only configuration: no real account, remote bindings or persistence.
  const directory = await mkdtemp(join(tmpdir(), "twn-d1-held-resolution-"));
  try {
    const configPath = join(directory, "wrangler.json");
    await writeFile(
      configPath,
      JSON.stringify({
        name: "twn-local-held-resolution-test",
        compatibility_date: "2026-11-01",
        d1_databases: [
          {
            binding: "DB",
            database_name: "local-held-resolution-test",
            database_id: "00000000-0000-4000-8000-000000000002",
            remote: false,
          },
        ],
      }),
    );
    const platform = await getPlatformProxy<{ DB: D1Like }>({
      configPath,
      persist: false,
      remoteBindings: false,
    });
    try {
      const db = platform.env.DB;
      for (const migration of [
        "0001_enquiries.sql",
        "0002_outbox_leases.sql",
        "0004_email_delivery_state.sql",
        "0007_held_resolution.sql",
      ]) {
        // These exact migrations have no semicolons in literals and at most one
        // trailing CREATE TRIGGER. Preserve that complete trigger body as one statement.
        const source = (await readFile(`migrations/${migration}`, "utf8"))
          .replace(/^--.*$/gm, "")
          .trim();
        const triggerStart = source.indexOf("CREATE TRIGGER ");
        const ddl = triggerStart === -1 ? source : source.slice(0, triggerStart);
        const statements = ddl
          .split(";")
          .map((statement) => statement.trim())
          .filter(Boolean);
        if (triggerStart !== -1) statements.push(source.slice(triggerStart));
        await db.batch(statements.map((statement) => db.prepare(statement)));
      }
      await db
        .prepare(
          "INSERT INTO enquiries (id, idempotency_key, created_at, payload_json, consent_at) " +
            "VALUES (?1, ?1, ?2, '{}', ?2)",
        )
        .bind(ID, CREATED)
        .run();
      await db
        .prepare(
          "INSERT INTO outbox (id, enquiry_id, kind, created_at, attempts, held_reason, notice_json, notice_version) " +
            "VALUES (?1, ?2, 'enquiry.created', ?3, 8, 'provider', '{}', 1)",
        )
        .bind(EVENT, ID, CREATED)
        .run();
      const review = {
        eventId: EVENT,
        createdAt: CREATED,
        attempts: 8,
        reason: "provider",
        disposition: "closed_without_replay",
      };
      const snapshot = await db.prepare("SELECT * FROM outbox").first();
      expect(await readHeldResolution(db, EVENT)).toBeNull();
      const outcomes = await Promise.all([
        recordHeldResolution(db, review, ACTOR, NOW),
        recordHeldResolution(db, { ...review, disposition: "handled_manually" }, ACTOR, NOW),
      ]);
      expect(outcomes.map((outcome) => outcome.status).sort()).toEqual(["conflict", "recorded"]);
      const winningDisposition =
        outcomes[0]!.status === "recorded" ? "closed_without_replay" : "handled_manually";
      expect(await readHeldResolution(db, EVENT)).toEqual({
        disposition: winningDisposition,
        resolvedAt: NOW,
      });
      expect(await db.prepare("SELECT * FROM outbox").first()).toEqual(snapshot);
      await expect(
        db.prepare("UPDATE notification_hold_resolution SET operator = 'changed'").run(),
      ).rejects.toThrow();
      await expect(
        db.prepare("UPDATE outbox SET notice_json = '{\"changed\":true}'").run(),
      ).rejects.toThrow();
      // This is an in-memory fictional parent, never a deployed retention operation.
      await db.prepare("DELETE FROM enquiries WHERE id = ?1").bind(ID).run();
      expect(await readHeldResolution(db, EVENT)).toBeNull();
      expect(await db.prepare("SELECT COUNT(*) AS c FROM outbox").first()).toEqual({ c: 0 });
    } finally {
      await platform.dispose();
    }
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}, 60_000);
