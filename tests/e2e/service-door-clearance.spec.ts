import { expect, test } from "@playwright/test";

test("service door labels keep readable clearance from arrows at responsive widths", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "Fixed CSS viewport matrix uses the desktop browser profile");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/", { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);

  for (const width of [320, 360, 390, 640, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const cards = await page.locator(".service-doors .door").evaluateAll((doors) =>
      doors.map((door) => {
        const title = door.querySelector(".door-name")!;
        const arrow = door.querySelector(".door-arrow")!.getBoundingClientRect();
        const card = door.getBoundingClientRect();
        const range = document.createRange();
        range.selectNodeContents(title);
        const fragments = Array.from(range.getClientRects());
        return {
          label: title.textContent,
          fragments: fragments.length,
          clearance: Math.min(
            ...fragments.map((rect) =>
              Math.max(
                arrow.left - rect.right,
                rect.left - arrow.right,
                arrow.top - rect.bottom,
                rect.top - arrow.bottom,
              ),
            ),
          ),
          contained:
            arrow.left >= card.left - 1 &&
            arrow.right <= card.right + 1 &&
            fragments.every(
              (rect) => rect.left >= card.left - 1 && rect.right <= card.right + 1,
            ),
        };
      }),
    );
    expect(cards).toHaveLength(9);
    for (const card of cards) {
      expect(card.fragments, `${width}px: ${card.label}`).toBeGreaterThan(0);
      expect(card.contained, `${width}px: ${card.label}`).toBe(true);
      expect(card.clearance, `${width}px: ${card.label}`).toBeGreaterThanOrEqual(7.5);
    }
  }
});
