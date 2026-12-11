import { describe, expect, it } from "vitest";
import { SITE } from "../../src/lib/site/config";

describe("site default meta description", () => {
  it("fits a search result snippet (at most 160 characters)", () => {
    expect(SITE.description.length).toBeLessThanOrEqual(160);
  });
});
