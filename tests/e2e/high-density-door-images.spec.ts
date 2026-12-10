import { expect, test } from "@playwright/test";

// Complement the DPR1 review: the smaller desktop/tablet hints must not starve
// high-density displays. Measure selected encoded width, not naturalWidth
// (which browsers can density-correct for responsive images).
for (const width of [768, 1440]) {
  test.describe(`service cards at ${width}px and DPR2`, () => {
    test.use({ viewport: { width, height: 1200 }, deviceScaleFactor: 2 });
    test("selects sufficient image width for the optimized slots", async ({
      page,
      browserName,
      isMobile,
    }, testInfo) => {
      test.skip(
        isMobile ||
          browserName !== "chromium" ||
          !!process.env["E2E_TARGET"] ||
          !!process.env["PLAYWRIGHT_BASE_URL"],
        "Isolated local Chromium high-density desktop review",
      );
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto("/", { waitUntil: "networkidle" });
      await page.evaluate(() => document.fonts.ready);
      const grid = page.locator(".service-doors");
      await expect(grid).toBeVisible();
      const inventory = await grid.evaluate(async (element, tablet) => {
        const images = Array.from(
          element.querySelectorAll<HTMLImageElement>(
            tablet
              ? "img.door-photo"
              : ".door-4 img.door-photo, .door-7 img.door-photo, .door-8 img.door-photo",
          ),
        );
        for (const image of images) image.loading = "eager";
        await Promise.all(images.map((image) => image.decode()));
        const entries = performance.getEntriesByType("resource") as PerformanceResourceTiming[];
        return {
          dpr: devicePixelRatio,
          cards: images.map((image) => {
            const selected = new URL(image.currentSrc).pathname;
            const candidates = Array.from(
              image.parentElement?.querySelectorAll<HTMLSourceElement>("source") ?? [],
            )
              .map((source) => source.srcset)
              .concat(image.srcset)
              .flatMap((srcset) => srcset.split(","))
              .map((candidate) => candidate.trim().split(/\s+/));
            const descriptor = candidates.find(
              ([url]) => url && new URL(url, document.baseURI).pathname === selected,
            )?.[1];
            return {
              selected,
              encodedWidth: descriptor?.endsWith("w") ? Number(descriptor.slice(0, -1)) : 0,
              slotWidth: image.closest(".door")?.getBoundingClientRect().width ?? 0,
              encodedBytes: entries
                .filter((entry) => entry.name === image.currentSrc)
                .reduce((sum, entry) => sum + entry.encodedBodySize, 0),
            };
          }),
        };
      }, width === 768);
      await testInfo.attach("high-density-door-image-inventory", {
        body: JSON.stringify({ width, ...inventory }, null, 2),
        contentType: "application/json",
      });
      // Load the non-target photographs too, after recording the measured subset.
      // Center the full grid with clearance for the sticky header and footer.
      const capture = await grid.evaluate(async (element) => {
        const images = Array.from(element.querySelectorAll<HTMLImageElement>("img.door-photo"));
        for (const image of images) image.loading = "eager";
        await Promise.all(images.map((image) => image.decode()));
        element.scrollIntoView({ block: "center", behavior: "instant" });
        await new Promise<void>((resolve) => {
          requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
        });
        const rect = element.getBoundingClientRect();
        return {
          decoded: images.filter((image) => image.naturalWidth > 0).length,
          top: rect.top,
          bottom: rect.bottom,
          viewportHeight: innerHeight,
        };
      });
      expect(capture.decoded).toBe(8);
      expect(capture.top).toBeGreaterThanOrEqual(100);
      expect(capture.bottom).toBeLessThanOrEqual(capture.viewportHeight - 100);
      // Capture the complete grid at actual device scale, before enforcing the
      // width floor so a failing profile also has review evidence.
      await testInfo.attach("high-density-service-grid", {
        body: await grid.screenshot({ animations: "disabled", scale: "device" }),
        contentType: "image/png",
      });
      expect(inventory.dpr).toBe(2);
      expect(inventory.cards).toHaveLength(width === 768 ? 7 : 3);
      for (const card of inventory.cards) {
        expect(card.slotWidth, card.selected).toBeGreaterThan(0);
        expect(card.encodedBytes, card.selected).toBeGreaterThan(0);
        expect(card.encodedWidth, card.selected).toBeGreaterThanOrEqual(
          Math.floor(card.slotWidth * inventory.dpr),
        );
      }
    });
  });
}
