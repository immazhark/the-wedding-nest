import { expect, test } from "@playwright/test";

for (const path of ["/", "/plan-your-event/"]) {
  test(`${path} does not load service-only gallery and lightbox rules`, async ({ page }) => {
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
        hasServiceGallery: /\.gallery-tile\b|\.lightbox-stage\b|\.svc-gallery\b/.test(css),
      };
    });
    const total =
      snapshot.external.reduce((sum, entry) => sum + entry.decodedBytes, 0) + snapshot.inlineBytes;
    await test.info().attach("service-gallery-css-isolation", {
      body: JSON.stringify({ path, total, ...snapshot }, null, 2),
      contentType: "application/json",
    });
    expect(snapshot.external.length).toBeGreaterThan(0);
    expect(snapshot.external.every((entry) => entry.decodedBytes > 0)).toBe(true);
    expect(snapshot.hasServiceGallery).toBe(false);
    if (path === "/") {
      await expect(page.locator("section.gallery")).toBeVisible();
    }
  });
}
