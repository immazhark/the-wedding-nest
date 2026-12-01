import { expect, test } from "@playwright/test";

for (const path of ["/", "/plan-your-event/", "/services/hyderabadi-wedding-catering/"]) {
  test(`${path} retains readable heading geometry when custom font requests fail`, async ({
    page,
    browserName,
  }, testInfo) => {
    test.skip(
      browserName !== "chromium" ||
        !!process.env["E2E_TARGET"] ||
        !!process.env["PLAYWRIGHT_BASE_URL"],
      "Measure isolated local built-preview font failure",
    );
    await page.emulateMedia({ reducedMotion: "reduce" });
    const blocked = new Set<string>();
    await page.route(/\.woff2(?:\?.*)?$/, async (route) => {
      blocked.add(new URL(route.request().url()).pathname);
      await route.abort("failed");
    });
    await page.goto(path, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    const heading = page.getByRole("heading", { level: 1 });
    await expect(heading).toBeVisible();
    expect((await heading.innerText()).trim().length).toBeGreaterThan(0);
    const geometry = await heading.evaluate((element) => {
      const bounds = element.getBoundingClientRect();
      const range = document.createRange();
      range.selectNodeContents(element);
      const rects = Array.from(range.getClientRects())
        .filter((rect) => rect.width > 0 && rect.height > 0)
        .map(({ left, right, width, height }) => ({ left, right, width, height }));
      return {
        viewport: innerWidth,
        pageWidth: document.documentElement.scrollWidth,
        heading: { left: bounds.left, right: bounds.right, width: bounds.width },
        rects,
      };
    });
    const cdp = await page.context().newCDPSession(page);
    const sampledFonts = [];
    try {
      await cdp.send("DOM.enable");
      await cdp.send("CSS.enable");
      const { root } = await cdp.send("DOM.getDocument", { depth: 0 });
      const { nodeIds } = await cdp.send("DOM.querySelectorAll", {
        nodeId: root.nodeId,
        selector: "h1, h1 span, h1 em",
      });
      for (const nodeId of nodeIds) {
        const { fonts } = await cdp.send("CSS.getPlatformFontsForNode", { nodeId });
        sampledFonts.push(...fonts);
      }
    } finally {
      await cdp.detach();
    }
    await testInfo.attach("font-failure-inventory", {
      body: JSON.stringify({ path, blocked: [...blocked], geometry, sampledFonts }, null, 2),
      contentType: "application/json",
    });
    expect([...blocked].some((name) => name.includes("fraunces-latin-opsz-normal"))).toBe(true);
    expect([...blocked].some((name) => name.includes("instrument-sans-latin-wght-normal"))).toBe(
      true,
    );
    expect(sampledFonts.some((font) => !font.isCustomFont && font.glyphCount > 0)).toBe(true);
    expect(sampledFonts.every((font) => !font.isCustomFont)).toBe(true);
    expect(geometry.pageWidth).toBeLessThanOrEqual(geometry.viewport + 1);
    expect(geometry.rects.length).toBeGreaterThan(0);
    for (const rect of geometry.rects) {
      expect(rect.left).toBeGreaterThanOrEqual(-1);
      expect(rect.right).toBeLessThanOrEqual(geometry.viewport + 1);
    }
    await testInfo.attach("font-failure-heading", {
      body: await heading.screenshot({ animations: "disabled" }),
      contentType: "image/png",
    });
  });
}
