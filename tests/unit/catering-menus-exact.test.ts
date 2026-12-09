import { describe, expect, it } from "vitest";
import { parseMenuBody } from "../../src/lib/services/menu";
import { requestedFiles } from "../../src/lib/services/photos";
import catering from "../../src/content/services/hyderabadi-wedding-catering.json";
import expected from "./fixtures-catering-menus.json";

// Independent fixture: transcribed from the owner's brochures, not derived from the site data.
const shown = catering.sections.flatMap((s) => {
  const m = parseMenuBody(s.body);
  return m ? [{ title: s.title, m }] : [];
});

describe("owner-approved catering menus", () => {
  it("has the four menus in order with exact names and taglines", () => {
    expect(shown.map((x) => [x.title, x.m.tagline])).toEqual(
      expected.map((e) => [e.title, e.tagline]),
    );
  });

  it("matches every category and dish, in order, with nothing extra", () => {
    for (const [i, e] of expected.entries()) {
      expect(shown[i]?.m.courses, e.title).toEqual(e.categories);
      expect(shown[i]?.m.notes, e.title).toEqual([]);
    }
  });

  it("totals 32 categories and 90 entries (7/17, 7/20, 8/23, 10/30)", () => {
    const per = shown.map((x) => [x.m.courses.length, x.m.courses.flatMap((c) => c.items).length]);
    expect(per).toEqual([
      [7, 17],
      [7, 20],
      [8, 23],
      [10, 30],
    ]);
  });

  it("keeps the combined Harees/Marag entry and no Harees/Haleem photo on Shahi", () => {
    expect(shown[1]?.m.courses[1]?.items[0]).toBe("Mutton Harees/Mutton Marag");
    expect(requestedFiles("hyderabadi-wedding-catering").join()).not.toMatch(/haleem|harees/i);
  });
});
