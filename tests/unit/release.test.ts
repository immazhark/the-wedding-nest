import { describe, expect, it } from "vitest";
import { previewNoticeMode } from "../../src/lib/site/release";

describe("release disclosure", () => {
  it("keeps the design warning by default", () => {
    expect(previewNoticeMode({})).toBe("design");
  });

  it.each(["false", "TRUE", "1", "", undefined])(
    "does not treat %s as public release approval",
    (publicRelease) => {
      expect(previewNoticeMode({ publicRelease })).toBe("design");
    },
  );

  it("allows an approved public brochure without enabling enquiries or indexing", () => {
    expect(previewNoticeMode({ publicRelease: "true" })).toBeNull();
  });

  it("does not mistake live-intake configuration for public release approval", () => {
    expect(
      previewNoticeMode({ enquiriesEnabled: "true", turnstileSiteKey: "a-real-site-key" }),
    ).toBe("design");
  });

  it.each([
    "1x00000000000000000000AA",
    "2x00000000000000000000AB",
    "1x00000000000000000000BB",
    "2x00000000000000000000BB",
    "3x00000000000000000000FF",
  ])("always discloses fictional-data submission for %s", (turnstileSiteKey) => {
    for (const publicRelease of [undefined, "true"]) {
      expect(
        previewNoticeMode({
          publicRelease,
          enquiriesEnabled: "true",
          turnstileSiteKey,
        }),
      ).toBe("test");
    }
  });
});
