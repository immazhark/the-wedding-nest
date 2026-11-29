import { expect, test } from "@playwright/test";
import { summarizeStartupResources } from "../../src/lib/site/resource-budget";

for (const path of ["/", "/plan-your-event/", "/services/hyderabadi-wedding-catering/"]) {
  test(`preview ${path} uses only first-party resources and stays within a lightweight JS budget`, async ({
    page,
    baseURL,
  }) => {
    const expectedOrigin = new URL(baseURL!).origin;
    const thirdParty: string[] = [];
    const failed: string[] = [];

    page.on("request", (request) => {
      const url = request.url();
      if (/^https?:\/\//.test(url) && new URL(url).origin !== expectedOrigin) {
        thirdParty.push(url);
      }
    });
    page.on("requestfailed", (request) => failed.push(request.url()));

    await page.goto(path, { waitUntil: "networkidle" });

    const snapshot = await page.evaluate(() => {
      const sizes = (entry: PerformanceResourceTiming) => ({
        pathname: new URL(entry.name).pathname,
        transferSize: entry.transferSize,
        encodedBodySize: entry.encodedBodySize,
        decodedBodySize: entry.decodedBodySize,
      });
      const navigation = performance.getEntriesByType("navigation")[0] as
        PerformanceNavigationTiming | undefined;
      const encoder = new TextEncoder();
      return {
        viewport: { width: innerWidth, height: innerHeight, devicePixelRatio },
        entries: (performance.getEntriesByType("resource") as PerformanceResourceTiming[]).map(
          sizes,
        ),
        navigation: navigation ? sizes(navigation) : null,
        inlineStyleBytes: Array.from(document.querySelectorAll("style")).reduce(
          (total, style) => total + encoder.encode(style.textContent ?? "").byteLength,
          0,
        ),
        priorityImages: Array.from(
          document.querySelectorAll<HTMLImageElement>('img[fetchpriority="high"]'),
          (img) => ({
            pathname: img.currentSrc ? new URL(img.currentSrc).pathname : null,
            naturalWidth: img.naturalWidth,
          }),
        ),
      };
    });
    const totals = summarizeStartupResources(snapshot.entries);
    const resources = {
      javascriptBytes: totals.javascript.accountedBytes,
      cssBytes: totals.css.accountedBytes,
      fontBytes: totals.font.accountedBytes,
      resourceCount: snapshot.entries.length,
    };

    // Diagnostic evidence only: startup at networkidle is not a throttled first-view
    // or gzip measurement. Keep existing regression ceilings and expose the font gap.
    await test.info().attach("startup-resource-inventory", {
      body: JSON.stringify(
        {
          path,
          measurement: "networkidle Resource Timing",
          ...snapshot,
          totals,
          fontTargetBytes: 60000,
          fontTargetExceeded: totals.font.accountedBytes > 60000,
        },
        null,
        2,
      ),
      contentType: "application/json",
    });

    test.info().annotations.push({
      type: "performance",
      description: `${path}: ${JSON.stringify(resources)}`,
    });
    expect(thirdParty, "No trackers, external fonts or remote assets in the preview").toEqual([]);
    expect(failed, "No failed startup resource requests").toEqual([]);
    // The published photo pages have a single priority image. Enforce the D2
    // encoded-payload ceiling for the actual selected image in these browser profiles.
    if (path !== "/plan-your-event/") {
      expect(snapshot.priorityImages).toHaveLength(1);
      const hero = snapshot.priorityImages[0]!;
      expect(hero.naturalWidth).toBeGreaterThan(0);
      const matching = snapshot.entries.filter((entry) => entry.pathname === hero.pathname);
      expect(matching, "Priority image must have a measurable resource entry").toHaveLength(1);
      const encodedBytes = matching[0]!.encodedBodySize;
      expect(encodedBytes, "Missing image payload is not budget compliance").toBeGreaterThan(0);
      expect(encodedBytes, `${path} selected hero image payload`).toBeLessThanOrEqual(90_000);
    }
    // Generous synthetic ceiling, not a claim about production LCP/INP/CLS at p75.
    expect(resources.javascriptBytes).toBeLessThan(180 * 1024);
    expect(resources.cssBytes).toBeLessThan(350 * 1024);
  });
}

test("critical latin fonts are preloaded and fetched only once", async ({ page }) => {
  await page.goto("/", { waitUntil: "networkidle" });
  const preloaded = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLLinkElement>('link[rel="preload"][as="font"]')].map(
      (link) => ({
        path: new URL(link.href).pathname,
        type: link.type,
        crossOrigin: link.crossOrigin,
      }),
    ),
  );
  expect(preloaded).toHaveLength(2);
  const paths = preloaded.map((link) => link.path);
  expect(paths.some((p) => /instrument-sans-latin-wght-normal\..+\.woff2$/.test(p))).toBe(true);
  expect(paths.some((p) => /fraunces-latin-opsz-normal\..+\.woff2$/.test(p))).toBe(true);
  for (const link of preloaded) {
    expect(link.type).toBe("font/woff2");
    // Fonts are fetched in anonymous CORS mode; a mismatch would download each file twice.
    expect(link.crossOrigin).toBe("anonymous");
  }
  const fetches = await page.evaluate(() =>
    (performance.getEntriesByType("resource") as PerformanceResourceTiming[]).map(
      (e) => new URL(e.name).pathname,
    ),
  );
  for (const path of paths) expect(fetches.filter((p) => p === path)).toHaveLength(1);
});

test("decor service photograph reduces the measured encoded payload by at least 20 percent", async ({
  page,
  isMobile,
}) => {
  await page.goto("/");
  const photo = page.locator(".door-2 img.door-photo");
  await photo.scrollIntoViewIfNeeded();
  const resource = await photo.evaluate(async (element) => {
    const image = element as HTMLImageElement;
    await image.decode();
    const selected = image.currentSrc;
    const entries = performance.getEntriesByName(
      selected,
      "resource",
    ) as PerformanceResourceTiming[];
    return {
      selected: new URL(selected).pathname,
      width: image.naturalWidth,
      bytes: entries.map((entry) => entry.encodedBodySize),
    };
  });
  expect(resource.selected).toContain("01-marigold-jasmine-backdrop");
  expect(resource.width).toBeGreaterThan(0);
  expect(resource.bytes).toHaveLength(1);
  expect(resource.bytes[0]).toBeGreaterThan(0);
  // Measured original: desktop 112,456 bytes; mobile 209,385 bytes.
  expect(resource.bytes[0]).toBeLessThanOrEqual(isMobile ? 167_508 : 89_964);
});

test("transport service photograph reduces the measured encoded payload by at least 20 percent", async ({
  page,
  isMobile,
}) => {
  await page.goto("/");
  const photo = page.locator(".door-7 img.door-photo");
  await photo.scrollIntoViewIfNeeded();
  const resource = await photo.evaluate(async (element) => {
    const image = element as HTMLImageElement;
    await image.decode();
    const selected = image.currentSrc;
    const entries = performance.getEntriesByName(
      selected,
      "resource",
    ) as PerformanceResourceTiming[];
    return {
      selected: new URL(selected).pathname,
      width: image.naturalWidth,
      bytes: entries.map((entry) => entry.encodedBodySize),
    };
  });
  expect(resource.selected).toContain("01-garlanded-car");
  expect(resource.width).toBeGreaterThan(0);
  expect(resource.bytes).toHaveLength(1);
  expect(resource.bytes[0]).toBeGreaterThan(0);
  // Measured original: desktop 81,166 bytes; mobile 99,995 bytes.
  expect(resource.bytes[0]).toBeLessThanOrEqual(isMobile ? 79_996 : 64_932);
});

test("hospitality service photograph reduces the measured encoded payload by at least 20 percent", async ({
  page,
  isMobile,
}) => {
  await page.goto("/");
  const photo = page.locator(".door-3 img.door-photo");
  await photo.scrollIntoViewIfNeeded();
  const resource = await photo.evaluate(async (element) => {
    const image = element as HTMLImageElement;
    await image.decode();
    const selected = image.currentSrc;
    const entries = performance.getEntriesByName(
      selected,
      "resource",
    ) as PerformanceResourceTiming[];
    return {
      selected: new URL(selected).pathname,
      width: image.naturalWidth,
      bytes: entries.map((entry) => entry.encodedBodySize),
    };
  });
  expect(resource.selected).toContain("01-long-banquet-table");
  expect(resource.width).toBeGreaterThan(0);
  expect(resource.bytes).toHaveLength(1);
  expect(resource.bytes[0]).toBeGreaterThan(0);
  // Measured original: desktop 44,731 bytes; mobile 78,526 bytes.
  expect(resource.bytes[0]).toBeLessThanOrEqual(isMobile ? 62_820 : 35_784);
});

test("venue service photograph reduces the measured encoded payload by at least 20 percent", async ({
  page,
  isMobile,
}, testInfo) => {
  await page.goto("/");
  const card = page.locator(".door-4");
  const photo = card.locator("img.door-photo");
  await photo.scrollIntoViewIfNeeded();
  const resource = await photo.evaluate(async (element) => {
    const image = element as HTMLImageElement;
    await image.decode();
    const selected = image.currentSrc;
    const entries = performance.getEntriesByName(
      selected,
      "resource",
    ) as PerformanceResourceTiming[];
    return {
      selected: new URL(selected).pathname,
      width: image.naturalWidth,
      bytes: entries.map((entry) => entry.encodedBodySize),
    };
  });
  expect(resource.selected).toContain("01-chandelier-ceiling");
  expect(resource.width).toBeGreaterThan(0);
  expect(resource.bytes).toHaveLength(1);
  expect(resource.bytes[0]).toBeGreaterThan(0);
  // Actual baseline: desktop 31,267 bytes; mobile 64,965 bytes.
  expect(resource.bytes[0]).toBeLessThanOrEqual(isMobile ? 51_972 : 25_013);
  await testInfo.attach("venue-image-payload", {
    body: JSON.stringify(resource, null, 2),
    contentType: "application/json",
  });
  await testInfo.attach("venue-service-card", {
    body: await card.screenshot({ animations: "disabled" }),
    contentType: "image/png",
  });
});
