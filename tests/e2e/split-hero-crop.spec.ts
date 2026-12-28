import { expect, test } from "@playwright/test";

// A phone must get one 4:3 hero file that matches its screen: not the wide photograph, not both.
for (const slug of ["trousseau-packing-hyderabad", "venue-coordination-hyderabad"])
  for (const [width, dpr, file] of [
    [360, 2, 720],
    [412, 2.625, 1082],
    [390, 3, 1180],
    [430, 3, 1290],
    [768, 2, 0],
  ] as const) {
    test.describe(`${slug} at ${width}px, DPR ${dpr}`, () => {
      test.use({ viewport: { width, height: 840 }, deviceScaleFactor: dpr });
      test(`downloads one ${file ? `${file}px 4:3` : "wide"} hero`, async ({ page, isMobile }) => {
        test.skip(isMobile, "The width and density matrix is set explicitly");
        const requested = new Set<string>();
        page.on("request", (r) => requested.add(r.url()));
        await page.goto(`/services/${slug}/`, { waitUntil: "load" });
        const hero = await page.locator(".svc-hero-figure img").evaluate(async (img) => {
          const image = img as HTMLImageElement;
          await image.decode();
          const bitmap = await createImageBitmap(await (await fetch(image.currentSrc)).blob());
          const urls = [...image.parentElement!.querySelectorAll("source, img")].flatMap((e) =>
            (e.getAttribute("srcset") ?? "").split(", ").map((x) => x.split(" ")[0]!),
          );
          return {
            urls: urls.map((u) => new URL(u, location.href).href),
            width: bitmap.width,
            ratio: bitmap.width / bitmap.height,
            priority: image.fetchPriority,
          };
        });
        expect(hero.urls.filter((u) => requested.has(u))).toHaveLength(1);
        expect(hero.priority).toBe("high");
        if (file) {
          expect(hero.width).toBe(file);
          expect(hero.ratio).toBeCloseTo(4 / 3, 1);
        } else expect(hero.width).toBeGreaterThan(1290);
      });
    });
  }
