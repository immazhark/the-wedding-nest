import { expect, test } from "@playwright/test";

const CATERING = "/services/hyderabadi-wedding-catering/";

test("catering film restores its poster under changing connection hints", async ({
  page,
}, testInfo) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.addInitScript(() => {
    const connection = Object.assign(new EventTarget(), { effectiveType: "2g", saveData: false });
    Object.defineProperty(navigator, "connection", { configurable: true, value: connection });
    Object.defineProperty(navigator, "onLine", { configurable: true, value: true });
  });
  // This is a read-only brochure acceptance test, never a deployed submission test.
  await page.route("**/*", (route) =>
    ["GET", "HEAD"].includes(route.request().method()) ? route.continue() : route.abort(),
  );
  await page.goto(CATERING);
  const frame = page.locator("[data-loop]");
  const poster = frame.locator(".loop-poster");
  const video = frame.locator("[data-loop-video]");
  const toggle = frame.locator("[data-loop-toggle]");
  await expect(frame).toHaveCount(1);
  await frame.scrollIntoViewIfNeeded();
  await expect(poster).toBeVisible();
  await expect
    .poll(() => poster.evaluate((image: HTMLImageElement) => image.naturalWidth))
    .toBeGreaterThan(0);

  const changeNetwork = (effectiveType: string, online = true) =>
    page.evaluate(
      ({ effectiveType, online }) => {
        const connection = (
          navigator as Navigator & { connection: EventTarget & { effectiveType: string } }
        ).connection;
        Object.defineProperty(navigator, "onLine", { configurable: true, value: online });
        connection.effectiveType = effectiveType;
        connection.dispatchEvent(new Event("change"));
        window.dispatchEvent(new Event(online ? "online" : "offline"));
      },
      { effectiveType, online },
    );

  const expectPoster = async () => {
    await expect(toggle).toBeHidden();
    await expect(frame).not.toHaveAttribute("data-playing", "");
    await expect(video).toHaveJSProperty("paused", true);
    await expect(poster).toBeVisible();
  };

  await expectPoster();
  await testInfo.attach("initial-2g-poster", {
    body: await frame.screenshot({ animations: "disabled" }),
    contentType: "image/png",
  });

  // A visible toggle after recovery proves the controller actually initialized.
  // Native playback on recovery is covered separately by the existing desktop test.
  await changeNetwork("4g");
  await expect(toggle).toBeVisible();
  await changeNetwork("slow-2g");
  await expectPoster();
  await testInfo.attach("live-slow-2g-poster", {
    body: await frame.screenshot({ animations: "disabled" }),
    contentType: "image/png",
  });

  await changeNetwork("4g");
  await expect(toggle).toBeVisible();
  await changeNetwork("4g", false);
  await expectPoster();
  await changeNetwork("4g");
  await expect(toggle).toBeVisible();
});

// A05: service film posters were raw JPEGs from /media/; they now come from the image pipeline.
for (const slug of ["hyderabadi-wedding-catering", "trousseau-packing-hyderabad"]) {
  test(`${slug} film poster is a responsive AVIF from the image pipeline`, async ({ page }) => {
    await page.goto(`/services/${slug}/`);
    const frame = page.locator("[data-loop]");
    await expect(frame.locator('picture source[type="image/avif"]')).toHaveCount(1);
    const poster = frame.locator("img.loop-poster");
    await expect(poster).toHaveAttribute("loading", "lazy");
    await expect(poster).not.toHaveAttribute("src", /^\/media\//);
  });
}
