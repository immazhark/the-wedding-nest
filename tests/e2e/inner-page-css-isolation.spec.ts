import { expect, test } from "@playwright/test";

for (const [path, baseline] of [["/", 63_425]] as const) {
  test(`${path} does not load inner-page panel, hero and film rules`, async ({ page }) => {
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
        hasInnerPages: /\.svc-panel\b|\.page-hero\b|\.loop-frame\b/.test(css),
        hasSharedArch: /\.arch-over\b/.test(css),
        hasSharedLoopToggle: /\.loop-toggle\b/.test(css),
      };
    });
    const total =
      snapshot.external.reduce((sum, entry) => sum + entry.decodedBytes, 0) + snapshot.inlineBytes;
    await test.info().attach("inner-page-css-isolation", {
      body: JSON.stringify({ path, baseline, total, ...snapshot }, null, 2),
      contentType: "application/json",
    });
    expect(snapshot.external.length).toBeGreaterThan(0);
    expect(snapshot.external.every((entry) => entry.decodedBytes > 0)).toBe(true);
    expect(snapshot.hasInnerPages).toBe(false);
    expect(snapshot.hasSharedArch).toBe(true);
    expect(snapshot.hasSharedLoopToggle).toBe(true);
    expect(total).toBeLessThanOrEqual(baseline - 2_000);
  });
}

test("inner routes retain their own layout rules", async ({ page }) => {
  await page.goto("/plan-your-event/");
  await expect(page.locator(".hero-arches-host")).toHaveCSS("position", "relative");
  await expect(page.locator(".planner-stage")).toHaveCSS("background-image", /linear-gradient/);
  await expect(page.locator(".planner-stage")).toHaveCSS("background-size", "52px 52px, 52px 52px");
  await page.goto("/services/hyderabadi-wedding-catering/");
  await expect(page.locator(".svc-panel").first()).toHaveCSS("display", "grid");
  await expect(page.locator(".loop-frame")).toHaveCSS("position", "relative");
});

for (const path of ["/plan-your-event/", "/privacy/"]) {
  test(`${path} excludes service-only panel and film styles`, async ({ page }) => {
    await page.goto(path);
    const css = await page.evaluate(() =>
      Array.from(document.styleSheets)
        .flatMap((sheet) => Array.from(sheet.cssRules, (rule) => rule.cssText))
        .join("\n"),
    );
    expect(css).not.toMatch(/\.svc-panel\b|\.svc-numeral\b|\.loop-frame\b/);
    expect(css).toMatch(/\.page-hero\b/);
    expect(css).toMatch(/\.loop-toggle\b/);
  });
}
