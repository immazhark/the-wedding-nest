import { expect, test } from "@playwright/test";

for (const [path, baseline] of [
  ["/plan-your-event/", 79_902],
  ["/services/hyderabadi-wedding-catering/", 70_572],
] as const) {
  test(`${path} does not ship homepage-only service-card styles`, async ({ page }) => {
    test.skip(
      !!process.env["E2E_TARGET"] || !!process.env["PLAYWRIGHT_BASE_URL"],
      "Compare the same built-preview measurement profile as the baseline",
    );
    await page.goto(path, { waitUntil: "networkidle" });
    const snapshot = await page.evaluate(() => {
      const encoder = new TextEncoder();
      const external = (performance.getEntriesByType("resource") as PerformanceResourceTiming[])
        .filter((entry) => new URL(entry.name).pathname.endsWith(".css"))
        .map((entry) => ({
          pathname: new URL(entry.name).pathname,
          decodedBytes: entry.decodedBodySize,
        }));
      const inline = Array.from(document.querySelectorAll("style")).map(
        (style) => encoder.encode(style.textContent ?? "").byteLength,
      );
      const loadedRules = Array.from(document.styleSheets).flatMap((sheet) =>
        Array.from(sheet.cssRules, (rule) => rule.cssText),
      );
      return {
        external,
        inlineBytes: inline.reduce((sum, size) => sum + size, 0),
        hasServiceDoors: loadedRules.some((rule) => rule.includes(".service-doors")),
      };
    });
    const total =
      snapshot.external.reduce((sum, entry) => sum + entry.decodedBytes, 0) + snapshot.inlineBytes;
    await test.info().attach("route-css-isolation", {
      body: JSON.stringify({ path, baseline, total, ...snapshot }, null, 2),
      contentType: "application/json",
    });
    expect(snapshot.external.length).toBeGreaterThan(0);
    expect(snapshot.external.every((entry) => entry.decodedBytes > 0)).toBe(true);
    expect(snapshot.hasServiceDoors).toBe(false);
    expect(total).toBeLessThanOrEqual(baseline - 1_000);
  });
}

test("homepage still loads service-card layout rules", async ({ page }) => {
  await page.goto("/");
  const doors = page.locator(".service-doors");
  await expect(doors).toHaveCSS("display", "grid");
  await expect(doors.locator(".door").first()).toHaveCSS("container-type", "inline-size");
});
