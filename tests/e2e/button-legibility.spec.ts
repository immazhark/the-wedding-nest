import { expect, test } from "@playwright/test";

// axe cannot see this: the sweep background lives on a pseudo-element, so an ink label on
// an ink button (invisible "Continue") passed every automated contrast check.
test("solid buttons draw their label in a colour distinct from their fill", async ({ page }) => {
  await page.goto("/plan-your-event/");
  await expect(page.locator(".btn-solid").first()).toBeAttached();
  const pairs = await page.$$eval(".btn-solid", (els) =>
    els.map((el) => {
      const s = getComputedStyle(el);
      return { label: el.textContent?.trim(), color: s.color, fill: s.backgroundColor };
    }),
  );
  for (const pair of pairs) expect(pair.color, pair.label).not.toBe(pair.fill);
});
