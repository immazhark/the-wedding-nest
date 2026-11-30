import { expect, test } from "@playwright/test";

for (const [path, baseline] of [
  ["/plan-your-event/", 66_961],
  ["/services/hyderabadi-wedding-catering/", 65_304],
] as const) {
  test(`${path} does not load homepage-only entrance and kitchen rules`, async ({ page }) => {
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
        hasHomeEntrance:
          /\.grand-stage\b|\.kitchen-arch\b|\.menu-rail-link\b|\.threshold-arch\b/.test(css),
        hasSharedArch: /\.arch-over\b/.test(css),
      };
    });
    const total =
      snapshot.external.reduce((sum, entry) => sum + entry.decodedBytes, 0) + snapshot.inlineBytes;
    await test.info().attach("home-entrance-css-isolation", {
      body: JSON.stringify({ path, baseline, total, ...snapshot }, null, 2),
      contentType: "application/json",
    });
    expect(snapshot.external.length).toBeGreaterThan(0);
    expect(snapshot.external.every((entry) => entry.decodedBytes > 0)).toBe(true);
    expect(snapshot.hasHomeEntrance).toBe(false);
    expect(snapshot.hasSharedArch).toBe(true);
    expect(total).toBeLessThanOrEqual(baseline - 1_000);
  });
}

test("home retains entrance, kitchen and shared arch layout", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".grand-stage")).toHaveCSS("display", "flex");
  await expect(page.locator(".kitchen-arch")).toHaveCSS("position", "relative");
  await expect(page.locator(".menu-rail-link").first()).toHaveCSS("display", "grid");
  await expect(page.locator(".threshold-arch")).toHaveCSS("position", "relative");
});
