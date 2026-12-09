import { expect, test } from "@playwright/test";
import expected from "../unit/fixtures-catering-menus.json" with { type: "json" };

test("every owner-approved category and dish renders, one per line, without overflow", async ({
  page,
}, info) => {
  await page.goto("/services/hyderabadi-wedding-catering/");
  const cards = page.locator(".menu-card");
  await expect(cards).toHaveCount(4);
  for (const [i, menu] of expected.entries()) {
    const card = cards.nth(i);
    await expect(card.locator(".svc-panel-title")).toHaveText(menu.title);
    expect(await card.locator(".menu-course dt").allTextContents()).toEqual(
      menu.categories.map((c) => c.label),
    );
    expect(
      await card
        .locator(".menu-course")
        .evaluateAll((els) =>
          els.map((e) => [...e.querySelectorAll("li")].map((li) => li.textContent?.trim())),
        ),
    ).toEqual(menu.categories.map((c) => c.items));
    await expect(card.locator(".menu-course li").first()).toBeVisible();
    await card.screenshot({ path: `test-results/menu-${i + 1}-${info.project.name}.png` });
  }
  await expect(page.locator(".menu-course dt")).toHaveCount(32);
  await expect(page.locator(".menu-course li")).toHaveCount(90);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
