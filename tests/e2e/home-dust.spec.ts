import { expect, test } from "@playwright/test";

type DustProbe = { draws: number; visible: boolean };

test("decorative opening particles settle and do not restart", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.addInitScript(() => {
    const probe = { draws: 0, visible: false };
    Object.assign(window, { __dustProbe: probe });
    const arc = CanvasRenderingContext2D.prototype.arc;
    const clear = CanvasRenderingContext2D.prototype.clearRect;
    CanvasRenderingContext2D.prototype.arc = function (...args) {
      if (this.canvas.hasAttribute("data-dust")) {
        probe.draws++;
        probe.visible = true;
      }
      return arc.apply(this, args);
    };
    CanvasRenderingContext2D.prototype.clearRect = function (...args) {
      if (this.canvas.hasAttribute("data-dust")) probe.visible = false;
      return clear.apply(this, args);
    };
  });
  await page.goto("/", { waitUntil: "domcontentloaded" });

  const state = () =>
    page.evaluate(() => {
      const probe = (window as Window & { __dustProbe?: DustProbe }).__dustProbe;
      if (!probe) throw new Error("Canvas lifecycle probe was not installed");
      return probe;
    });
  await expect.poll(async () => (await state()).draws).toBeGreaterThan(0);
  await expect.poll(async () => (await state()).visible, { timeout: 6000 }).toBe(false);
  const canvas = page.locator("[data-dust]");
  await expect(canvas).toHaveAttribute("width", "0");
  await expect(canvas).toHaveAttribute("height", "0");
  await expect(canvas).toHaveCSS("pointer-events", "none");
  const box = await canvas.boundingBox();
  expect(box?.width).toBeGreaterThan(0);
  expect(box?.height).toBeGreaterThan(0);
  const settled = await state();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  // Sample across multiple animation frames to catch a restarted loop.
  await page.waitForTimeout(250);
  expect(await state()).toEqual(settled);
  await expect(canvas).toHaveAttribute("width", "0");
  await expect(canvas).toHaveAttribute("height", "0");
});

test("Data Saver leaves decorative canvas uninitialized", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "connection", {
      configurable: true,
      value: Object.assign(new EventTarget(), { saveData: true }),
    });
  });
  await page.goto("/");
  const size = await page.locator("[data-dust]").evaluate((canvas: HTMLCanvasElement) => ({
    width: canvas.width,
    height: canvas.height,
  }));
  expect(size).toEqual({ width: 300, height: 150 });
});

// #399: motion work used to run while the hero photograph was still loading and delayed its paint.
test("opening motion waits until the hero photograph has loaded", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.addInitScript(() => {
    const arc = CanvasRenderingContext2D.prototype.arc;
    CanvasRenderingContext2D.prototype.arc = function (...args) {
      if (this.canvas.hasAttribute("data-dust")) performance.mark("dust");
      return arc.apply(this, args);
    };
  });
  await page.route(/01-stage-wide/, async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1000));
    await route.continue();
  });
  await page.goto("/", { waitUntil: "load" });
  await page.waitForFunction(() => performance.getEntriesByName("dust").length > 0);
  const early = await page.evaluate(() => {
    const [navigation] = performance.getEntriesByType(
      "navigation",
    ) as PerformanceNavigationTiming[];
    const work = [
      ...performance.getEntriesByName("dust"),
      ...performance.getEntriesByType("resource").filter((e) => /gsap|ScrollTrigger/i.test(e.name)),
    ];
    return work.filter((e) => e.startTime < navigation!.loadEventStart).length;
  });
  expect(early).toBe(0);
});

type MotionProbe = { release?: () => void };

for (const effectiveType of ["4g", "2g", "slow-2g"]) {
  test(`constrained startup skips the optional scroll story on ${effectiveType}`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.addInitScript((type) => {
      Object.defineProperty(navigator, "connection", {
        configurable: true,
        value: Object.assign(new EventTarget(), { saveData: type === "4g", effectiveType: type }),
      });
      Object.defineProperty(navigator, "onLine", { configurable: true, value: true });
      Object.defineProperty(document, "hidden", { configurable: true, value: false });
      Object.assign(window, { __motionProbe: {} });
      window.requestIdleCallback = (callback) => {
        (window as Window & { __motionProbe?: MotionProbe }).__motionProbe!.release = () =>
          callback({ didTimeout: false, timeRemaining: () => 50 });
        return 1;
      };
    }, effectiveType);
    await page.goto("/");
    await expect(page.locator("html")).not.toHaveClass(/motion-ok/);
    await expect(page.locator(".grand")).toHaveCSS("padding-bottom", "0px");
    await expect(page.locator(".pin-spacer")).toHaveCount(0);
    expect(
      await page.evaluate(() =>
        Boolean((window as Window & { __motionProbe?: MotionProbe }).__motionProbe!.release),
      ),
    ).toBe(false);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });
}

test("a connection change before idle releases the optional hero reservation", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "connection", {
      configurable: true,
      value: Object.assign(new EventTarget(), { saveData: false, effectiveType: "4g" }),
    });
    Object.defineProperty(navigator, "onLine", { configurable: true, value: true });
    Object.defineProperty(document, "hidden", { configurable: true, value: false });
    Object.assign(window, { __motionProbe: {} });
    window.requestIdleCallback = (callback) => {
      (window as Window & { __motionProbe?: MotionProbe }).__motionProbe!.release = () =>
        callback({ didTimeout: false, timeRemaining: () => 50 });
      return 1;
    };
  });
  await page.goto("/");
  await expect(page.locator("html")).toHaveClass(/motion-ok/);
  await page.evaluate(() => {
    const connection = (navigator as Navigator & { connection: { saveData: boolean } }).connection;
    connection.saveData = true;
    (window as Window & { __motionProbe?: MotionProbe }).__motionProbe!.release!();
  });
  await expect(page.locator("html")).not.toHaveClass(/motion-ok/);
  await expect(page.locator(".grand")).toHaveCSS("padding-bottom", "0px");
  await expect(page.locator(".pin-spacer")).toHaveCount(0);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});
