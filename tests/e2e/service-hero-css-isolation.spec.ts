import { expect, test } from "@playwright/test";

for (const [path, baseline] of [
  ["/", 65_983],
  ["/plan-your-event/", 61_355],
] as const) {
  test(`${path} does not load service-only hero and team rules`, async ({ page }) => {
    test.skip(
      !!process.env["E2E_TARGET"] || !!process.env["PLAYWRIGHT_BASE_URL"],
      "Measure the built-preview stylesheet profile",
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
        hasServiceHero: /\.svc-hero\b|\.svc-team\b|\.svc-reel\b/.test(css),
        hasSharedArch: /\.arch-over\b/.test(css),
      };
    });
    const total =
      snapshot.external.reduce((sum, entry) => sum + entry.decodedBytes, 0) + snapshot.inlineBytes;
    await test.info().attach("service-hero-css-isolation", {
      body: JSON.stringify({ path, baseline, total, ...snapshot }, null, 2),
      contentType: "application/json",
    });
    expect(snapshot.external.length).toBeGreaterThan(0);
    expect(snapshot.external.every((entry) => entry.decodedBytes > 0)).toBe(true);
    expect(snapshot.hasServiceHero).toBe(false);
    expect(snapshot.hasSharedArch).toBe(true);
    expect(total).toBeLessThanOrEqual(baseline - 1_000);
  });
}

test("catering retains service hero and team layout", async ({ page }) => {
  await page.goto("/services/hyderabadi-wedding-catering/");
  await expect(page.locator(".svc-hero")).toHaveCSS("display", "grid");
  await expect(page.locator(".svc-hero-figure")).toHaveCSS("position", "relative");
  await expect(page.locator(".svc-team-photo")).toBeVisible();
  await expect(page.locator(".loop-frame")).toHaveCSS("position", "relative");
});
