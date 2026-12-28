import { expect, test } from "@playwright/test";

// The phone crop must replace the wide photograph, never join it, and must still fill the opening.
for (const [width, dpr, wide] of [
  [360, 2, false],
  [412, 2.625, false],
  [390, 3, false],
  [480, 2, false],
  [481, 2, true],
  [768, 2, true],
  [1440, 1, true],
] as const) {
  test.describe(`${width}px at DPR ${dpr}`, () => {
    test.use({ viewport: { width, height: 840 }, deviceScaleFactor: dpr });
    test(`the home hero downloads one ${wide ? "wide" : "cropped"} photograph`, async ({
      page,
      isMobile,
    }) => {
      test.skip(isMobile, "The width and density matrix is set explicitly");
      const requested: string[] = [];
      page.on("request", (r) => {
        if (/01-stage-wide\./.test(r.url())) requested.push(new URL(r.url()).pathname);
      });
      await page.goto("/", { waitUntil: "load" });
      const hero = await page.locator(".grand-photo img").evaluate(async (img) => {
        const image = img as HTMLImageElement;
        await image.decode();
        const file = await createImageBitmap(await (await fetch(image.currentSrc)).blob());
        return {
          path: new URL(image.currentSrc).pathname,
          ratio: file.width / file.height,
          priority: image.fetchPriority,
          loading: image.loading,
        };
      });
      expect(new Set(requested)).toEqual(new Set([hero.path]));
      expect(hero.ratio).toBeCloseTo(wide ? 1.5 : 0.8, 1);
      expect(hero).toMatchObject({ priority: "high", loading: "eager" });
    });
  });
}
