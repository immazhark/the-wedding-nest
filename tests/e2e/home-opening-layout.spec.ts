import { expect, test, type Page } from "@playwright/test";

// #399: first paint on a phone waited for layout of the whole page.
const skipped = (page: Page) =>
  page.evaluate(() =>
    ["#services", "#approach", "body > footer"].map(
      (s) => getComputedStyle(document.querySelector(s)!).contentVisibility,
    ),
  );

test("sections below the opening wait until the page has loaded, then lay out normally", async ({
  page,
}) => {
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route(/01-stage-wide/, async (route) => {
    await held;
    await route.continue();
  });
  await page.goto("/", { waitUntil: "domcontentloaded" });
  expect(await skipped(page)).toEqual(["auto", "auto", "auto"]);
  release();
  await page.waitForLoadState("load");
  expect(await skipped(page)).toEqual(["visible", "visible", "visible"]);
});

test("a jump link lands on its section and stays there", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#approach", { waitUntil: "domcontentloaded" });
  expect(await skipped(page)).toEqual(["visible", "visible", "visible"]);
  await page.waitForLoadState("load");
  await expect(page.locator("#approach")).toBeInViewport();
});
