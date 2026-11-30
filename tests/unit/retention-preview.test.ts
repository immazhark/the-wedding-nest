import { describe, expect, it } from "vitest";
import { previewRetentionImpact } from "../../src/worker/privacy";
import type { D1Like } from "../../src/worker/types";

const CUTOFF = "2026-11-30T00:00:00.000Z";

function fixture(row: unknown): D1Like {
  return {
    prepare: () => ({
      bind: (cutoff: string) => {
        expect(cutoff).toBe(CUTOFF);
        return { first: async () => row };
      },
    }),
  } as unknown as D1Like;
}

describe("retention preview count integrity", () => {
  it.each([
    [0, 0, 0],
    [2, 2, 2],
    [5, 2, 3],
  ])(
    "accepts valid totals including overlapping warning counts (%s, %s, %s)",
    async (candidateCount, nonNewCount, pendingOutboxCount) => {
      const db = fixture({
        candidate_count: candidateCount,
        non_new_count: nonNewCount,
        pending_outbox_count: pendingOutboxCount,
      });
      expect(await previewRetentionImpact(db, CUTOFF)).toEqual({
        candidateCount,
        nonNewCount,
        pendingOutboxCount,
      });
    },
  );

  it.each([
    [1, 2, 0],
    [1, 0, 2],
    [2, -1, 0],
    [2, 1.5, 0],
    [Number.MAX_SAFE_INTEGER + 1, 0, 0],
  ])(
    "rejects inconsistent or invalid counts (%s, %s, %s)",
    async (candidate_count, non_new_count, pending_outbox_count) => {
      const db = fixture({ candidate_count, non_new_count, pending_outbox_count });
      await expect(previewRetentionImpact(db, CUTOFF)).rejects.toThrow(
        "Invalid retention preview data",
      );
    },
  );

  it("rejects a missing aggregate row", async () => {
    await expect(previewRetentionImpact(fixture(null), CUTOFF)).rejects.toThrow(
      "Invalid retention preview data",
    );
  });
});
