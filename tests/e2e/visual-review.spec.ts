import { expect, test } from "@playwright/test";

// Evidence for creative review, not approval of photography, claims, or visual direction.
// Screenshots live in ephemeral CI artifacts, never in the deployed site or source tree.
test.describe("responsive design review", () => {
  test.skip(({ isMobile }) => isMobile, "Fixed viewport matrix uses desktop browser projects");
  test.skip(
    process.env["E2E_TARGET"] === "workerd",
    "Visual captures run once against the local built preview",
  );

  for (const [route, label] of [
    ["/", "home"],
    ["/plan-your-event/", "planner"],
    ["/services/hyderabadi-wedding-catering/", "catering"],
  ] as const) {
    for (const width of [360, 768, 1024, 1440]) {
      test(`${label} at ${width}px remains navigable and captures review evidence`, async ({
        page,
        browserName,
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

        // A 768px two-column slot is 346px wide; even its 1.12x hover enlargement
        // fits the 480w candidate at DPR 1. Record actual selected source and bytes.
        if (label === "home" && width === 768 && browserName === "chromium") {
          const inventory = await page.evaluate(() => {
            const entries = performance.getEntriesByType("resource") as PerformanceResourceTiming[];
            return {
              dpr: devicePixelRatio,
              cards: Array.from(
                document.querySelectorAll<HTMLImageElement>(".service-doors img.door-photo"),
                (image) => {
                  const selected = new URL(image.currentSrc).pathname;
                  const candidates = Array.from(
                    image.parentElement?.querySelectorAll<HTMLSourceElement>("source") ?? [],
                  )
                    .map((source) => source.srcset)
                    .concat(image.srcset)
                    .flatMap((srcset) => srcset.split(","))
                    .map((candidate) => candidate.trim().split(/\s+/));
                  const widthDescriptor = candidates.find(
                    ([url]) => url && new URL(url, document.baseURI).pathname === selected,
                  )?.[1];
                  return {
                    selected,
                    widthDescriptor,
                    slotWidth: image.closest(".door")?.getBoundingClientRect().width,
                    encodedBytes: entries
                      .filter((entry) => entry.name === image.currentSrc)
                      .reduce((sum, entry) => sum + entry.encodedBodySize, 0),
                  };
                },
              ),
            };
          });
          await test.info().attach("tablet-door-image-inventory", {
            body: JSON.stringify(inventory, null, 2),
            contentType: "application/json",
          });
          expect(inventory.dpr).toBe(1);
          expect(inventory.cards).toHaveLength(8);
          for (const card of inventory.cards) {
            expect(card.slotWidth).toBeGreaterThan(0);
            expect(card.slotWidth).toBeLessThanOrEqual(390);
            expect(card.widthDescriptor).toBe("480w");
            expect(card.encodedBytes).toBeGreaterThan(0);
          }
        }

        await test.info().attach(`${label}-${width}px`, {
          body: await page.screenshot({ fullPage: true, animations: "disabled" }),
          contentType: "image/png",
        });
      });
    }
  }
});
