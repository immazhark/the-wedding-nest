import { expect, test } from "@playwright/test";

test("open mobile menu stays attached to the header bottom across viewport reflows", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 700, height: 650 });
  await page.goto("/");
  await page.getByRole("button", { name: "Menu" }).click();
  const header = page.locator("[data-site-header]");
  const menu = page.locator("[data-menu]");
  const gap = () =>
    page.evaluate(() => {
      const header = document.querySelector("[data-site-header]")!;
      const menu = document.querySelector("[data-menu]")!;
      return Math.abs(menu.getBoundingClientRect().top - header.getBoundingClientRect().bottom);
    });
  await expect.poll(gap).toBeLessThanOrEqual(2);
  // Natural reflow. The header height may or may not change here (only the design-preview banner wraps).
  await page.setViewportSize({ width: 320, height: 650 });
  await expect(menu).toHaveAttribute("data-open", "");
  await expect.poll(gap).toBeLessThanOrEqual(2);
  // Forced reflow, the same in every build mode: grow the header (the menu is now detached by the
  // growth), then resize so the menu must re-measure and re-attach.
  // Grow and measure in one task: a late resize event may re-attach the menu before a second call.
  const detached = await header.evaluate((element: HTMLElement) => {
    element.style.paddingBottom = "48px";
    const menu = document.querySelector("[data-menu]")!;
    return Math.abs(menu.getBoundingClientRect().top - element.getBoundingClientRect().bottom);
  });
  expect(detached).toBeGreaterThan(40);
  await page.setViewportSize({ width: 360, height: 650 });
  await expect.poll(gap).toBeLessThanOrEqual(2);
  await page.setViewportSize({ width: 700, height: 650 });
  await expect.poll(gap).toBeLessThanOrEqual(2);
  await page.keyboard.press("Escape");
  await expect(menu).not.toHaveAttribute("data-open", "");
  await expect(page.locator("main")).not.toHaveAttribute("inert");
});

test("open mobile menu preserves asymmetric safe-area clearance and scrollable last action", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 700, height: 330 });
  await page.goto("/");
  await page.getByRole("button", { name: "Menu" }).click();
  const menu = page.locator("[data-menu]");
  await menu.evaluate((element: HTMLElement) => {
    // Override the inset inputs only: this is simulated geometry, not a real cutout.
    element.style.setProperty("--menu-safe-l", "36px");
    element.style.setProperty("--menu-safe-r", "44px");
    element.style.setProperty("--menu-safe-b", "34px");
    element.scrollTop = element.scrollHeight;
  });
  const metrics = await menu.evaluate((element) => {
    const style = getComputedStyle(element);
    const bounds = element.getBoundingClientRect();
    const last = element.querySelector("li:last-child a")!.getBoundingClientRect();
    return {
      left: parseFloat(style.paddingLeft),
      right: parseFloat(style.paddingRight),
      bottom: parseFloat(style.paddingBottom),
      scrollable: element.scrollHeight > element.clientHeight,
      lastLeft: last.left - bounds.left,
      lastRight: bounds.right - last.right,
      lastBottom: bounds.bottom - last.bottom,
    };
  });
  expect(metrics.left).toBe(56);
  expect(metrics.right).toBe(64);
  expect(metrics.bottom).toBe(66);
  expect(metrics.scrollable).toBe(true);
  expect(metrics.lastLeft).toBeGreaterThanOrEqual(55.5);
  expect(metrics.lastRight).toBeGreaterThanOrEqual(63.5);
  expect(metrics.lastBottom).toBeGreaterThanOrEqual(65.5);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Menu" })).toBeFocused();
});
