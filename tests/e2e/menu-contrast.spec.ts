import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

/**
 * The open mobile menu must be legible. Closed-state axe sweeps cannot see this: on 25 Dec the
 * live panel painted ivory section links on an ivory panel (1:1) while every scan passed.
 */
const PAGES = ["/", "/services/hyderabadi-wedding-catering/", "/plan-your-event/"];

async function openMenu(page: Page, path: string) {
  await page.goto(path);
  await page.getByRole("button", { name: "Menu" }).click();
  await expect(page.getByRole("navigation", { name: "Primary" })).toHaveAttribute("data-open", "");
  // Let the panel fade and the staggered link entrance finish before reading colours.
  await page.evaluate(() =>
    Promise.all(document.getAnimations().map((a) => a.finished.catch(() => undefined))),
  );
}

/** WCAG contrast ratio between each section link and the first opaque background behind it. */
function linkContrasts(page: Page) {
  return page.$$eval("#site-menu .nav-link:not(.btn)", (links) => {
    const rgb = (c: string) => (c.match(/[\d.]+/g) ?? []).map(Number);
    const lum = ([r = 0, g = 0, b = 0]: number[]) => {
      const f = (v: number) => {
        const s = v / 255;
        return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
      };
      return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
    };
    return links.map((link) => {
      let el: Element | null = link;
      let bg = "rgba(0, 0, 0, 0)";
      while (el && (rgb(bg)[3] ?? 1) === 0) {
        bg = getComputedStyle(el).backgroundColor;
        el = el.parentElement;
      }
      const [a, b] = [lum(rgb(getComputedStyle(link).color)), lum(rgb(bg))];
      return {
        label: link.textContent?.trim(),
        ratio: (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05),
      };
    });
  });
}

test.describe("open mobile menu legibility", () => {
  test.skip(({ isMobile }) => !isMobile, "mobile only");

  for (const reducedMotion of ["no-preference", "reduce"] as const) {
    test(`section links meet AA contrast on every header variant (${reducedMotion} motion)`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion });
      for (const path of PAGES) {
        await openMenu(page, path);
        const contrasts = await linkContrasts(page);
        expect(contrasts.map((c) => c.label)).toEqual(["Services", "Occasions", "Approach"]);
        for (const { label, ratio } of contrasts)
          expect(ratio, `${path} "${label}" contrast`).toBeGreaterThanOrEqual(4.5);
      }
    });
  }

  test("axe finds no violations inside the open menu", async ({ page }) => {
    for (const path of PAGES) {
      await openMenu(page, path);
      const { violations } = await new AxeBuilder({ page })
        .include("#site-menu")
        .withTags(["wcag2a", "wcag2aa"])
        .analyze();
      expect(violations.map((v) => `${path} ${v.id}`)).toEqual([]);
    }
  });
});
