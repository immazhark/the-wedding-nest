import { expect, test } from "@playwright/test";

// The phone crop must replace the wide photograph, never join it, and must be wide enough that
// covering the tall opening never cuts into the crop's height (which would change the framing).
for (const [width, height, dpr, wide] of [
  [320, 568, 2, false],
  [360, 780, 2, false],
  [412, 839, 2.625, false],
  [390, 844, 3, false],
  [480, 640, 2, false],
  [481, 840, 2, true],
  [1440, 900, 1, true],
] as const) {
  test.describe(`${width}px at DPR ${dpr}`, () => {
    test.use({ viewport: { width, height }, deviceScaleFactor: dpr });
    test(`the nikah hero downloads one ${wide ? "wide" : "cropped"} photograph`, async ({
      page,
      isMobile,
    }) => {
      test.skip(isMobile, "The width and density matrix is set explicitly");
      const requested: string[] = [];
      page.on("request", (r) => {
        if (/01-stage-wide-cream-florals\./.test(r.url()))
          requested.push(new URL(r.url()).pathname);
      });
      await page.goto("/services/nikah-decoration-hyderabad/", { waitUntil: "load" });
      const hero = await page.locator(".svc-hero-photo img").evaluate(async (img) => {
        const image = img as HTMLImageElement;
        await image.decode();
        const file = await createImageBitmap(await (await fetch(image.currentSrc)).blob());
        return {
          path: new URL(image.currentSrc).pathname,
          ratio: file.width / file.height,
          frame: image.clientWidth / image.clientHeight,
          priority: image.fetchPriority,
          loading: image.loading,
        };
      });
      expect(new Set(requested)).toEqual(new Set([hero.path]));
      expect(hero.ratio).toBeCloseTo(wide ? 1.5 : 0.75, 1);
      if (!wide) expect(hero.frame).toBeLessThan(hero.ratio);
      expect(hero).toMatchObject({ priority: "high", loading: "eager" });
    });
  });
}
