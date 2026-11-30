import { expect, test } from "@playwright/test";

for (const [path, baseline] of [
  ["/", 75_441],
  ["/plan-your-event/", 75_799],
] as const) {
  test(`${path} does not load service-only menu styles`, async ({ page }) => {
    test.skip(
      !!process.env["E2E_TARGET"] || !!process.env["PLAYWRIGHT_BASE_URL"],
      "Compare the same local built-preview profiles as the baseline",
    );
    await page.goto(path, { waitUntil: "networkidle" });
    const snapshot = await page.evaluate(() => {
      const external = (performance.getEntriesByType("resource") as PerformanceResourceTiming[])
        .filter((entry) => new URL(entry.name).pathname.endsWith(".css"))
        .map((entry) => ({
          pathname: new URL(entry.name).pathname,
          decodedBytes: entry.decodedBodySize,
        }));
      const inlineBytes = Array.from(document.querySelectorAll("style")).reduce(
        (sum, style) => sum + new TextEncoder().encode(style.textContent ?? "").byteLength,
        0,
      );
      const css = Array.from(document.styleSheets)
        .flatMap((sheet) => Array.from(sheet.cssRules, (rule) => rule.cssText))
        .join("\n");
      return {
        external,
        inlineBytes,
        hasServiceMenu: /\.menu-(?:course|card|switch-link)\b|\.dessert-list\b/.test(css),
      };
    });
    const total =
      snapshot.external.reduce((sum, entry) => sum + entry.decodedBytes, 0) + snapshot.inlineBytes;
    await test.info().attach("service-menu-css-isolation", {
      body: JSON.stringify({ path, baseline, total, ...snapshot }, null, 2),
      contentType: "application/json",
    });
    expect(snapshot.external.length).toBeGreaterThan(0);
    expect(snapshot.external.every((entry) => entry.decodedBytes > 0)).toBe(true);
    expect(snapshot.hasServiceMenu).toBe(false);
    expect(total).toBeLessThanOrEqual(baseline - 1_000);
  });
}

test("approved catering page retains menu and dessert layout", async ({ page }) => {
  await page.goto("/services/hyderabadi-wedding-catering/");
  await expect(page.locator(".menu-card").first()).toHaveCSS("display", "grid");
  await expect(page.locator(".menu-course").first()).toHaveCSS("display", "grid");
  await expect(page.locator(".menu-switch-link").first()).toHaveCSS("display", "flex");
  await expect(page.locator(".dessert-list")).toHaveCSS("display", "flex");
});
