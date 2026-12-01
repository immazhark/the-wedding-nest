import { expect, test } from "@playwright/test";

for (const path of ["/", "/plan-your-event/", "/services/hyderabadi-wedding-catering/"]) {
  test(`${path} records first-viewport typography and loaded font resources`, async ({
    page,
    browserName,
  }, testInfo) => {
    test.skip(
      browserName !== "chromium" ||
        !!process.env["E2E_TARGET"] ||
        !!process.env["PLAYWRIGHT_BASE_URL"],
      "Compare local Chromium built-preview profiles",
    );
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(path, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);

    // Record the computed typography of text nodes intersecting the first viewport.
    // A wrapping run can extend beyond the viewport; this is a conservative inventory,
    // not proof of individual glyph fallback or a production transfer measurement.
    const snapshot = await page.evaluate(() => {
      const runs = new Map<
        string,
        { count: number; codePoints: Set<number>; fontSizes: Set<string> }
      >();
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      const range = document.createRange();
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const parent = node.parentElement;
        const value = node.textContent?.trim();
        if (!parent || !value || parent.closest("script, style, noscript, template, svg")) continue;
        const style = getComputedStyle(parent);
        if (style.visibility !== "visible" || style.display === "none") continue;
        let transparent = false;
        for (
          let ancestor: HTMLElement | null = parent;
          ancestor;
          ancestor = ancestor.parentElement
        ) {
          if (Number(getComputedStyle(ancestor).opacity) === 0) {
            transparent = true;
            break;
          }
        }
        if (transparent) continue;
        range.selectNodeContents(node);
        if (
          !Array.from(range.getClientRects()).some(
            (rect) =>
              rect.width > 0 &&
              rect.height > 0 &&
              rect.left < innerWidth &&
              rect.right > 0 &&
              rect.top < innerHeight &&
              rect.bottom > 0,
          )
        )
          continue;
        const key = JSON.stringify({
          family: style.fontFamily,
          style: style.fontStyle,
          weight: style.fontWeight,
          opticalSizing: style.fontOpticalSizing,
          transform: style.textTransform,
        });
        const run = runs.get(key) ?? {
          count: 0,
          codePoints: new Set<number>(),
          fontSizes: new Set<string>(),
        };
        run.count++;
        for (const character of value) run.codePoints.add(character.codePointAt(0)!);
        run.fontSizes.add(style.fontSize);
        runs.set(key, run);
      }
      return {
        viewport: { width: innerWidth, height: innerHeight, devicePixelRatio },
        typography: Array.from(runs, ([key, run]) => ({
          ...JSON.parse(key),
          textRuns: run.count,
          sourceCodePoints: Array.from(run.codePoints).sort((a, b) => a - b),
          fontSizes: Array.from(run.fontSizes).sort(),
        })),
        loadedFaces: Array.from(document.fonts)
          .filter((face) => face.status === "loaded")
          .map(({ family, style, weight, unicodeRange }) => ({
            family,
            style,
            weight,
            unicodeRange,
          })),
        paint: performance.getEntriesByType("paint").map(({ name, startTime }) => ({
          name,
          startTime,
        })),
        fontRequests: (performance.getEntriesByType("resource") as PerformanceResourceTiming[])
          .filter((entry) => /\.woff2$/.test(new URL(entry.name).pathname))
          .map((entry) => ({
            pathname: new URL(entry.name).pathname,
            encodedBytes: entry.encodedBodySize,
            transferBytes: entry.transferSize,
            startTime: entry.startTime,
            responseEnd: entry.responseEnd,
          })),
      };
    });
    // Chromium reports the platform fonts actually used for heading glyphs, including fallback.
    // Parent and descendant counts overlap; these are samples, not additive glyph totals.
    const cdp = await page.context().newCDPSession(page);
    const headingFonts = [];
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
        headingFonts.push(fonts);
      }
    } finally {
      await cdp.detach();
    }
    expect(headingFonts.flat().some((font) => font.isCustomFont && font.glyphCount > 0)).toBe(true);
    await testInfo.attach("first-viewport-font-inventory", {
      body: JSON.stringify({ path, ...snapshot, headingFonts }, null, 2),
      contentType: "application/json",
    });
    expect(snapshot.typography.length).toBeGreaterThan(0);
    expect(snapshot.loadedFaces.length).toBeGreaterThan(0);
    expect(snapshot.fontRequests.length).toBeGreaterThan(0);
    expect(snapshot.fontRequests.every((entry) => entry.encodedBytes > 0)).toBe(true);
    // Interim regression ceiling, not achievement of the 60 KB D2 target.
    // #288 measured exactly 178,916 encoded bytes across all six profiles.
    const encodedBytes = snapshot.fontRequests.reduce((sum, entry) => sum + entry.encodedBytes, 0);
    expect(encodedBytes, "Do not regress the verified startup font baseline").toBeLessThanOrEqual(
      178_916,
    );
    expect(new Set(snapshot.fontRequests.map((entry) => entry.pathname)).size).toBe(
      snapshot.fontRequests.length,
    );
  });
}
