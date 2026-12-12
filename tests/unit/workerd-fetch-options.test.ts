import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// workerd throws on fetch(..., { redirect: "error" }) ("use manual and check the response").
// Mocked fetch hides that, so a real Turnstile/Resend/Access call failed only on staging
// (HTTP 503 verification_unavailable, 12 Dec 2026). Keep it out of Worker code.
describe("Worker fetch options", () => {
  it('never uses redirect: "error", which workerd rejects', () => {
    const offenders = readdirSync("src/worker")
      .filter((f) => f.endsWith(".ts"))
      .filter((f) => /redirect\s*:\s*["']error["']/.test(readFileSync(`src/worker/${f}`, "utf8")));
    expect(offenders).toEqual([]);
  });
});
