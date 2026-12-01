import { expect, test } from "@playwright/test";
import { gzipSync } from "node:zlib";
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
    expect(snapshot.inlineStyleBytes, "D2 inline style-tag payload").toBeLessThanOrEqual(14_000);

    // Measure the exact built startup resources, not a presumed HTTP compression.
    // Restrict this independent measurement to the local built preview.
    if (!process.env["E2E_TARGET"] && !process.env["PLAYWRIGHT_BASE_URL"]) {
      const assets = snapshot.entries.filter((entry) =>
        /\.(?:m?js|cjs|css)$/i.test(entry.pathname),
      );
      const measured = [];
      for (const entry of assets) {
        expect(entry.decodedBodySize, `Missing decoded bytes: ${entry.pathname}`).toBeGreaterThan(
          0,
        );
        const url = new URL(entry.pathname, expectedOrigin);
        expect(url.origin).toBe(expectedOrigin);
        const response = await page.request.get(url.href, { maxRedirects: 0 });
        try {
          expect(response.ok(), entry.pathname).toBe(true);
          const bytes = await response.body();
          expect(bytes.length, entry.pathname).toBe(entry.decodedBodySize);
          measured.push({
            pathname: entry.pathname,
            rawBytes: bytes.length,
            gzipBytes: gzipSync(bytes, { level: 6 }).length,
          });
        } finally {
          await response.dispose();
        }
      }
      const inline = await page.evaluate(() => ({
        javascript: Array.from(document.querySelectorAll<HTMLScriptElement>("script:not([src])"))
          .filter((script) => !["application/ld+json", "application/json"].includes(script.type))
          .map((script) => script.textContent ?? "")
          .filter(Boolean),
        css: Array.from(document.querySelectorAll("style"), (style) => style.textContent ?? ""),
      }));
      const gzipBytes = (sources: string[]) =>
        sources.reduce((total, source) => total + gzipSync(source, { level: 6 }).length, 0);
      const js = measured.filter((entry) => !entry.pathname.endsWith(".css"));
      const css = measured.filter((entry) => entry.pathname.endsWith(".css"));
      expect(js.length, "Startup JS resources must be measured").toBeGreaterThan(0);
      expect(css.length, "Startup CSS resources must be measured").toBeGreaterThan(0);
      const jsGzipBytes =
        js.reduce((total, entry) => total + entry.gzipBytes, 0) + gzipBytes(inline.javascript);
      const cssRawBytes =
        css.reduce((total, entry) => total + entry.rawBytes, 0) + snapshot.inlineStyleBytes;
      const cssGzipBytes =
        css.reduce((total, entry) => total + entry.gzipBytes, 0) + gzipBytes(inline.css);
      await test.info().attach("startup-code-budget", {
        body: JSON.stringify(
          {
            path,
            measurement: "local built-preview bodies; gzip level 6 per resource and inline block",
            measured,
            jsGzipBytes,
            cssRawBytes,
            cssGzipBytes,
            inlineStyleBytes: snapshot.inlineStyleBytes,
            cssRawTargetExceeded: cssRawBytes > 60_000,
          },
          null,
          2,
        ),
        contentType: "application/json",
      });
      expect(jsGzipBytes, "D2 startup JavaScript gzip payload").toBeLessThanOrEqual(90_000);
      // #280 completes the measured raw CSS budget on all three public routes.
      expect(cssRawBytes, `D2 ${path} startup CSS raw payload`).toBeLessThanOrEqual(60_000);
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
  // Static review evidence must not depend on scroll-linked animation timing.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);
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
  // #286 measured 17,709 desktop bytes; require another 20% desktop saving.
  expect(resource.bytes[0]).toBeLessThanOrEqual(isMobile ? 51_972 : 14_167);
  await testInfo.attach("venue-image-payload", {
    body: JSON.stringify(resource, null, 2),
    contentType: "application/json",
  });
  await expect(photo).toBeVisible();
  await photo.evaluate(async (element) => {
    await (element as HTMLImageElement).decode();
    await new Promise<void>((resolve) => {
      requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
    });
  });
  await testInfo.attach("venue-service-card", {
    body: await card.screenshot({ animations: "disabled" }),
    contentType: "image/png",
  });
});

test("makeup service photograph reduces the measured encoded payload by at least 20 percent", async ({
  page,
  isMobile,
}, testInfo) => {
  // Static review evidence must not depend on scroll-linked animation timing.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);
  const card = page.locator(".door-6");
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
  expect(resource.selected).toContain("01-mehndi-hands-gathering");
  expect(resource.width).toBeGreaterThan(0);
  expect(resource.bytes).toHaveLength(1);
  expect(resource.bytes[0]).toBeGreaterThan(0);
  // Actual baseline: desktop 39,351 bytes; mobile 68,401 bytes.
  // #286 measured 23,796 desktop bytes; require another 20% desktop saving.
  expect(resource.bytes[0]).toBeLessThanOrEqual(isMobile ? 54_720 : 19_036);
  await testInfo.attach("makeup-image-payload", {
    body: JSON.stringify(resource, null, 2),
    contentType: "application/json",
  });
  await expect(photo).toBeVisible();
  await photo.evaluate(async (element) => {
    await (element as HTMLImageElement).decode();
    await new Promise<void>((resolve) => {
      requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
    });
  });
  await testInfo.attach("makeup-service-card", {
    body: await card.screenshot({ animations: "disabled" }),
    contentType: "image/png",
  });
});

test("gifting photograph meets the desktop payload budget and records both profiles", async ({
  page,
  isMobile,
}, testInfo) => {
  // Static review evidence must not depend on scroll-linked animation timing.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);
  const card = page.locator(".door-9");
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
  expect(resource.selected).toContain("01-tulle-wrapped-basket");
  expect(resource.width).toBeGreaterThan(0);
  expect(resource.bytes).toHaveLength(1);
  expect(resource.bytes[0]).toBeGreaterThan(0);
  // Actual desktop baseline: 75,048 bytes. The mobile lazy image was not requested
  // in the baseline startup report, so record its payload without inventing a ceiling.
  // #283 verified 40,303 desktop bytes; the narrower slot should save another 20%.
  if (!isMobile) expect(resource.bytes[0]).toBeLessThanOrEqual(32_242);
  await testInfo.attach("gifting-image-payload", {
    body: JSON.stringify(resource, null, 2),
    contentType: "application/json",
  });
  await expect(photo).toBeVisible();
  await photo.evaluate(async (element) => {
    await (element as HTMLImageElement).decode();
    await new Promise<void>((resolve) => {
      requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
    });
  });
  await testInfo.attach("gifting-service-card", {
    body: await card.screenshot({ animations: "disabled" }),
    contentType: "image/png",
  });
});
