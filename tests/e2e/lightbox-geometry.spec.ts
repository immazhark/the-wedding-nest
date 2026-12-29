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
        // Firefox rejects decode() inside <picture> until the new request has started.
        await new Promise((resolve) => {
          image.onload = resolve;
          image.src = `/__lightbox-test-${name}.svg`;
        });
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

test("lightbox controls and caption stay inside simulated nonzero safe-area insets", async ({
  page,
}) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/services/hyderabadi-wedding-catering/");
  await page.evaluate(() => {
    document.body.insertAdjacentHTML(
      "beforeend",
      '<dialog class="lightbox" data-test-lightbox><div class="lightbox-stage"><picture><img class="lightbox-img" alt="Test photograph" src="data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%27600%27 height=%271000%27%3E%3Crect width=%27600%27 height=%271000%27 fill=%27%23ac8650%27/%3E%3C/svg%3E"></picture></div><p class="lightbox-caption">Photograph with a caption that remains readable.</p><button class="lightbox-btn lightbox-close">Close</button><button class="lightbox-btn lightbox-prev">Previous</button><button class="lightbox-btn lightbox-next">Next</button></dialog>',
    );
    const dialog = document.querySelector<HTMLDialogElement>("[data-test-lightbox]")!;
    // Browser emulation cannot recreate hardware cutouts. Override only the
    // CSS inputs to verify the geometry with representative asymmetric values.
    for (const [edge, value] of Object.entries({ top: 24, right: 44, bottom: 34, left: 36 })) {
      dialog.style.setProperty(`--safe-${edge}`, `${value}px`);
    }
    dialog.showModal();
  });
  const dialog = page.locator("[data-test-lightbox]");
  await dialog.locator("img").evaluate((image: HTMLImageElement) => image.decode());
  await page.evaluate(() => document.fonts.ready);
  const bounds = (await dialog.boundingBox())!;
  const stage = (await dialog.locator(".lightbox-stage").boundingBox())!;
  const caption = (await dialog.locator(".lightbox-caption").boundingBox())!;
  const photo = (await dialog.locator("img").boundingBox())!;
  for (const selector of [".lightbox-close", ".lightbox-prev", ".lightbox-next"]) {
    const control = (await dialog.locator(selector).boundingBox())!;
    expect(control.x).toBeGreaterThanOrEqual(bounds.x + 35.5);
    expect(control.x + control.width).toBeLessThanOrEqual(bounds.x + bounds.width - 43.5);
    expect(control.y).toBeGreaterThanOrEqual(bounds.y + 23.5);
    expect(control.y + control.height).toBeLessThanOrEqual(bounds.y + bounds.height - 33.5);
  }
  expect(stage.x).toBeGreaterThanOrEqual(bounds.x + 35.5);
  expect(stage.y).toBeGreaterThanOrEqual(bounds.y + 23.5);
  expect(stage.x + stage.width).toBeLessThanOrEqual(bounds.x + bounds.width - 43.5);
  expect(photo.height).toBeGreaterThan(0);
  expect(photo.y + photo.height).toBeLessThanOrEqual(caption.y + 0.5);
  expect(caption.y + caption.height).toBeLessThanOrEqual(bounds.y + bounds.height - 33.5);
});
