import { expect, test } from "@playwright/test";

test("rapidly reopening the mobile menu cancels stale section focus", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 650 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const header = page.locator("[data-site-header]");
  const menu = page.locator("[data-menu]");
  await expect(header).toHaveAttribute("data-menu-ready", "");
  await expect(page.locator("main")).not.toHaveAttribute("inert");
  const result = await page.evaluate(async () => {
    const toggle = document.querySelector<HTMLButtonElement>("[data-menu-toggle]")!;
    const menu = document.querySelector<HTMLElement>("[data-menu]")!;
    const link = menu.querySelector<HTMLAnchorElement>('a[href="/#services"]')!;
    const target = document.getElementById("services")!;
    const focus = target.focus.bind(target);
    let calls = 0;
    target.focus = (options) => {
      calls++;
      focus(options);
    };
    try {
      // Isolate the controller's deferred focus from native hash navigation.
      link.addEventListener("click", (event) => event.preventDefault(), { once: true });
      toggle.click();
      link.click();
      toggle.click();
      await new Promise<void>((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0)));
      return { calls, insideMenu: menu.contains(document.activeElement) };
    } finally {
      target.focus = focus;
    }
  });
  expect(result).toEqual({ calls: 0, insideMenu: true });
  await expect(menu).toHaveAttribute("data-open", "");
  await expect(page.locator("main")).toHaveAttribute("inert", "");
  await page.keyboard.press("Escape");
  await expect(menu).not.toHaveAttribute("data-open", "");
  await expect(page.locator("main")).not.toHaveAttribute("inert");
  await expect(page.getByRole("button", { name: "Menu" })).toBeFocused();
});
