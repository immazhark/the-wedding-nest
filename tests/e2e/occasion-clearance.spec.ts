import { expect, test } from "@playwright/test";

test("mobile occasion text clears its decorative numeral column", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);
  const rows = page.locator(".occasion-row");
  expect(await rows.count()).toBeGreaterThan(0);

  const measure = () =>
    rows.evaluateAll((items) =>
      items.map((row) => {
        const numeralWidth = Number.parseFloat(getComputedStyle(row, "::before").width);
        const numeralStart = row.getBoundingClientRect().right - numeralWidth;
        const textRight = Math.max(
          ...Array.from(row.children).flatMap((child) => {
            const range = document.createRange();
            range.selectNodeContents(child);
            return Array.from(range.getClientRects(), (rect) => rect.right);
          }),
        );
        return numeralStart - textRight;
      }),
    );

  for (const width of [320, 360, 390, 430]) {
    await page.setViewportSize({ width, height: 900 });
    await page.mouse.move(0, 0);
    for (const clearance of await measure()) {
      expect(clearance, `Resting clearance at ${width}px`).toBeGreaterThanOrEqual(8);
    }
    const wedding = rows.getByRole("link", { name: "Shaadi / Wedding" });
    await wedding.focus();
    await expect(wedding).toBeFocused();
    for (const clearance of await measure()) {
      expect(clearance, `Focused clearance at ${width}px`).toBeGreaterThanOrEqual(8);
    }
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(1);
    await wedding.blur();
  }
});
