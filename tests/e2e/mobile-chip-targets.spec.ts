import { expect, test } from "@playwright/test";

test("occasion and service chips retain comfortable mobile touch targets", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);
  const services = page.locator(".service-chips a");
  const occasions = page.locator(".chip-row .chip-link");
  expect(await services.count()).toBeGreaterThan(0);
  expect(await occasions.count()).toBeGreaterThan(0);
  for (const width of [320, 360, 390, 430]) {
    await page.setViewportSize({ width, height: 650 });
    for (const links of [services, occasions]) {
      const dimensions = await links.evaluateAll((items) =>
        items.map((item) => {
          const { height, width } = item.getBoundingClientRect();
          return { height, width };
        }),
      );
      for (const target of dimensions) {
        expect(target.height).toBeGreaterThanOrEqual(44);
        expect(target.width).toBeGreaterThanOrEqual(44);
      }
    }
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow, `Horizontal overflow at ${width}px`).toBeLessThanOrEqual(1);
  }
});
