import { expect, test } from "@playwright/test";

test("planner introduction clears the decorative arch at every narrow breakpoint", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/plan-your-event/");
  await page.evaluate(() => document.fonts.ready);
  for (const width of [320, 360, 390, 430, 640, 768]) {
    await page.setViewportSize({ width, height: 700 });
    const gap = await page.evaluate(() => {
      const header = document.querySelector(".page-hero header")!.getBoundingClientRect();
      const stage = document.querySelector(".planner-stage")!.getBoundingClientRect();
      return stage.top - header.bottom;
    });
    expect(gap, `Introduction-to-arch clearance at ${width}px`).toBeGreaterThanOrEqual(23.5);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  }
});
