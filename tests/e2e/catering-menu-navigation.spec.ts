import { expect, test } from "@playwright/test";

test.use({ javaScriptEnabled: false });

test("catering menus provide native keyboard navigation in both directions", async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/services/hyderabadi-wedding-catering/");
  const index = page.getByRole("navigation", { name: "Choose a menu" });
  const choices = index.getByRole("link");
  await expect(choices).toHaveCount(4);
  for (let i = 0; i < 4; i++) {
    const choice = choices.nth(i);
    const card = page.locator(`#menu-${i + 1}`);
    await choice.press("Enter");
    await expect(page).toHaveURL(new RegExp(`#menu-${i + 1}$`));
    await expect(card).toBeFocused();
    const back = card.getByRole("link", { name: "Back to menu choices" });
    await expect(back).toBeVisible();
    expect((await back.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await back.press("Enter");
    await expect(page).toHaveURL(/#menu-index$/);
    await expect(index).toBeFocused();
    // Safari skips links on Tab unless the user turns that on, so WebKit stops here.
    if (browserName === "webkit") continue;
    await page.keyboard.press("Tab");
    await expect(choices.first()).toBeFocused();
  }
});
