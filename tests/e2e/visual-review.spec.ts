import { expect, test } from "@playwright/test";

// Evidence for creative review, not approval of photography, claims, or visual direction.
// Screenshots live in ephemeral CI artifacts, never in the deployed site or source tree.
test.describe("responsive design review", () => {
  test.skip(({ isMobile }) => isMobile, "Fixed viewport matrix uses desktop browser projects");
  test.skip(
    process.env["E2E_TARGET"] === "workerd",
    "Visual captures run once against the local built preview",
  );

  test("service captions remain clear of their arrows from 320px through 4K", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/", { waitUntil: "networkidle" });
    const cards = page.locator(".service-doors .door");
    await expect(cards).toHaveCount(9);

    for (const width of [320, 360, 390, 640, 768, 1024, 1280, 1440, 1920, 3840]) {
      await page.setViewportSize({ width, height: 900 });
      const measurements = await cards.evaluateAll(async (elements) => {
        await document.fonts.ready;
        await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
        return elements.map((card) => {
          const name = card.querySelector(".door-name")!;
          const arrow = card.querySelector(".door-arrow")!.getBoundingClientRect();
          const bounds = card.getBoundingClientRect();
          const range = document.createRange();
          range.selectNodeContents(name);
          const rects = Array.from(range.getClientRects());
          const gap = Math.min(
            ...rects.map((r) =>
              Math.max(
                arrow.left - r.right,
                r.left - arrow.right,
                arrow.top - r.bottom,
                r.top - arrow.bottom,
              ),
            ),
          );
          const contained = [arrow, ...rects].every(
            (r) =>
              r.left >= bounds.left - 1 &&
              r.right <= bounds.right + 1 &&
              r.top >= bounds.top - 1 &&
              r.bottom <= bounds.bottom + 1,
          );
          return { label: name.textContent, gap, contained, textRects: rects.length };
        });
      });
      for (const { label, gap, contained, textRects } of measurements) {
        expect(textRects, `${width}px: ${label} must render text`).toBeGreaterThan(0);
        expect(contained, `${width}px: ${label} must not be clipped`).toBe(true);
        expect(gap, `${width}px: ${label} must clear the arrow`).toBeGreaterThanOrEqual(7.5);
      }
    }
  });

  for (const [route, label] of [
    ["/", "home"],
    ["/plan-your-event/", "planner"],
    ["/services/hyderabadi-wedding-catering/", "catering"],
  ] as const) {
    for (const width of [360, 768, 1024, 1440]) {
      test(`${label} at ${width}px remains navigable and captures review evidence`, async ({
        page,
      }) => {
        await page.setViewportSize({ width, height: 900 });
        await page.emulateMedia({ reducedMotion: "reduce" });
        await page.goto(route, { waitUntil: "networkidle" });
        await page.evaluate(async () => {
          await document.fonts.ready;
        });

        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(overflow, `${route} at ${width}px`).toBeLessThanOrEqual(1);

        const toggle = page.getByRole("button", { name: "Menu" });
        const nav = page.getByRole("navigation", { name: "Primary" });
        if (width < 768) {
          await expect(toggle).toBeVisible();
          await toggle.click();
          await expect(nav.getByRole("link", { name: "Services" })).toBeVisible();
          await page.keyboard.press("Escape");
          await expect(toggle).toHaveAttribute("aria-expanded", "false");
        } else {
          await expect(toggle).toBeHidden();
          await expect(nav.getByRole("link", { name: "Services" })).toBeVisible();
        }

        // Full-page screenshots do not reliably trigger offscreen lazy image loads.
        // Make all existing image elements eager in this review session only; production
        // loading behavior and performance measurements are deliberately untouched.
        const unavailable = await page.evaluate(async () => {
          const images = Array.from(document.images);
          for (const image of images) image.loading = "eager";
          const results = await Promise.all(
            images.map(async (image) => {
              try {
                await image.decode();
                if (image.naturalWidth > 0) return null;
              } catch {
                // Report the failing asset rather than silently capturing a blank frame.
              }
              return image.currentSrc || image.src;
            }),
          );
          return results.filter((source) => source !== null);
        });
        expect(unavailable, "All review photographs and images must decode").toEqual([]);

        await test.info().attach(`${label}-${width}px`, {
          body: await page.screenshot({ fullPage: true, animations: "disabled" }),
          contentType: "image/png",
        });
      });
    }
  }
});
