import { expect, test } from "@playwright/test";

test("lightbox photos fit the available stage without obscuring wrapped captions", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  // Exercise the service-route stylesheet without publishing a gallery service.
  await page.route("**/__lightbox-test-*.svg", async (route) => {
    const portrait = route.request().url().endsWith("portrait.svg");
    const [width, height] = portrait ? [600, 1000] : [1200, 600];
    await route.fulfill({
      contentType: "image/svg+xml",
      body: `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="100%" height="100%" fill="#ac8650"/></svg>`,
    });
  });
  await page.goto("/services/hyderabadi-wedding-catering/");
  await page.evaluate(() => {
    document.body.insertAdjacentHTML(
      "beforeend",
      '<dialog class="lightbox" data-test-lightbox><div class="lightbox-stage"><picture><img class="lightbox-img" alt="Test image"></picture></div><p class="lightbox-caption">1 of 8. A wide wedding stage with a cream floral arrangement, draped fabric, elegant upholstered seating, decorative white flowers and greenery, illuminated under warm lights.</p><button type="button" class="lightbox-btn lightbox-close">Close</button></dialog>',
    );
    document.querySelector<HTMLDialogElement>("[data-test-lightbox]")!.showModal();
  });
  await page.evaluate(() => document.fonts.ready);
  const dialog = page.locator("[data-test-lightbox]");
  const photo = dialog.locator("img");
  const caption = dialog.locator(".lightbox-caption");

  for (const [width, height] of [
    [320, 480],
    [390, 600],
    [844, 390],
    [1280, 600],
  ] as const) {
    await page.setViewportSize({ width, height });
    for (const [orientation, ratio] of [
      ["portrait", 0.6],
      ["landscape", 2],
    ] as const) {
      await photo.evaluate(async (element, name) => {
        const image = element as HTMLImageElement;
        image.src = `/__lightbox-test-${name}.svg`;
        await image.decode();
      }, orientation);
      const image = (await photo.boundingBox())!;
      const text = (await caption.boundingBox())!;
      const stage = (await dialog.locator(".lightbox-stage").boundingBox())!;
      expect(image.width).toBeGreaterThan(0);
      expect(image.height).toBeGreaterThan(0);
      expect(image.y).toBeGreaterThanOrEqual(stage.y + 63.5);
      expect(image.y + image.height).toBeLessThanOrEqual(text.y + 0.5);
      expect(image.x).toBeGreaterThanOrEqual(15.5);
      expect(image.x + image.width).toBeLessThanOrEqual(width - 15.5);
      expect(text.y + text.height).toBeLessThanOrEqual(height + 0.5);
      expect(image.width / image.height).toBeCloseTo(ratio, 2);
    }
  }
});
