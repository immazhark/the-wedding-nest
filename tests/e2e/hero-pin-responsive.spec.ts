import { expect, test } from "@playwright/test";

test("hero pin follows the live viewport breakpoint without leaving a spacer", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "Resize the desktop browser across the actual hero breakpoint");
  await page.setViewportSize({ width: 1280, height: 600 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const stage = page.locator(".grand-stage");
  const pin = page.locator(".pin-spacer > .grand-stage");
  await expect(pin).toHaveCount(1, { timeout: 15000 });
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(pin).toHaveCount(0);
  await expect(stage).toHaveCount(1);
  await expect(page.locator(".grand")).toHaveCSS("padding-bottom", "0px");
  await page.setViewportSize({ width: 1280, height: 600 });
  await expect(pin).toHaveCount(1);
  await expect(page.locator(".grand")).toHaveCSS("padding-bottom", "420px");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(pin).toHaveCount(0);
  await expect(page.locator(".grand")).toHaveCSS("padding-bottom", "0px");
  await expect(stage.getByRole("heading", { level: 1 })).toBeVisible();
});
