import { expect, test } from "@playwright/test";

test("planner contact fallback stays usable when modules fail", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  let removedModules = 0;
  await page.route("**/*", async (route) => {
    if (route.request().resourceType() !== "document") {
      await route.continue();
      return;
    }
    // Firefox asks for zstd, which Playwright's fetch cannot decode; gzip works in every engine.
    const response = await route.fetch({
      headers: { ...route.request().headers(), "accept-encoding": "gzip" },
    });
    const html = await response.text();
    const body = html.replace(
      /<script\b[^>]*\btype=["']module["'][^>]*>[\s\S]*?<\/script>/gi,
      () => {
        removedModules++;
        return "";
      },
    );
    await route.fulfill({ response, body });
  });
  await page.goto("/plan-your-event/");
  expect(removedModules).toBeGreaterThan(0);
  await expect(page.locator("html")).toHaveClass(/\bjs\b/);
  const fallback = page.locator("[data-planner-fallback]");
  await expect(fallback).toBeVisible();
  await expect(fallback.getByRole("link", { name: "Instagram" })).toHaveAttribute(
    "href",
    "https://www.instagram.com/twn.events/",
  );
  await expect(fallback.getByRole("link", { name: "+91 99669 73113" })).toHaveAttribute(
    "href",
    "tel:+919966973113",
  );
  await expect(page.locator("[data-planner-form]")).toBeHidden();
  await expect(page.locator("[data-planner-interactive]")).toHaveAttribute("inert", "");
});

test("hiding the fallback after a late module load shifts nothing above the form", async ({
  page,
}) => {
  await page.setViewportSize({ width: 412, height: 823 });
  // Hold scripts back so the browser paints the no-JS fallback first, as slow devices do.
  await page.route("**/*.js", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 600));
    await route.continue();
  });
  await page.goto("/plan-your-event/");
  await expect(page.locator("[data-planner-form]")).toBeVisible();
  const cls = await page.evaluate(
    () =>
      new Promise<number>((resolve) => {
        let sum = 0;
        new PerformanceObserver((list) => {
          for (const e of list.getEntries() as unknown as {
            value: number;
            hadRecentInput: boolean;
          }[])
            if (!e.hadRecentInput) sum += e.value;
        }).observe({ type: "layout-shift", buffered: true });
        setTimeout(() => resolve(sum), 300);
      }),
  );
  expect(cls).toBeLessThanOrEqual(0.02);
});

test("planner reveals its form only after initialization", async ({ page }) => {
  await page.goto("/plan-your-event/");
  await expect(page.locator("[data-planner-form]")).toBeVisible();
  await expect(page.locator("[data-planner-interactive]")).not.toHaveAttribute("inert", "");
  await expect(page.locator("[data-planner-fallback]")).toBeHidden();
});
