import { describe, expect, it } from "vitest";
import { OCCASIONS, SERVICES } from "../../src/lib/enquiry/schema";
import { readPlannerIntent } from "../../src/lib/enquiry/intent";
import { validateEnquiry } from "../../src/lib/enquiry/validate";

// Owner decisions, review of 8 Dec 2026 (TWN-01..04, TWN-19, TWN-21).
describe("owner feedback: occasions and services", () => {
  it("orders the five primary occasions Engagement, Pre-Wedding, Nikah, Valima, Post-Wedding", () => {
    const ids = OCCASIONS.filter((o) => o.group === "wedding").map((o) => o.id);
    expect(ids.slice(0, 5)).toEqual([
      "engagement",
      "pre-wedding",
      "nikah",
      "walima",
      "post-wedding",
    ]);
    expect(OCCASIONS.find((o) => o.id === "pre-wedding")?.label).toMatch(/Mehendi/);
  });

  it("uses the owner spellings and never the retired ones", () => {
    const labels = [...OCCASIONS, ...SERVICES].map((x) => x.label).join("|");
    expect(labels).toContain("Valima");
    expect(labels).toContain("Mehendi");
    expect(labels).not.toMatch(/Walima|Mehndi|Sangeet|Something else|Invitations|stationery/i);
  });

  it("removes Sangeet, Something else and Invitations & stationery, and keeps makeup non-bridal", () => {
    const ids = [...OCCASIONS, ...SERVICES].map((x) => x.id as string);
    for (const retired of ["sangeet", "other", "mehndi", "invitations"]) {
      expect(ids).not.toContain(retired);
    }
    expect(SERVICES.find((s) => s.id === "makeup")?.label).toBe("Non-Bridal Makeup & Beauty");
  });

  it("ignores stale links to retired offerings", () => {
    expect(readPlannerIntent("?occasion=sangeet")).toEqual({});
    expect(readPlannerIntent("?service=invitations")).toEqual({});
  });

  it("rejects a submitted retired occasion", () => {
    const result = validateEnquiry({
      occasions: ["sangeet"],
      services: [],
      scope: "full-planning",
    });
    expect(JSON.stringify(result)).not.toMatch(/"sangeet"/);
  });
});
