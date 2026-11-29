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
      toggle.click();
      document.addEventListener("click", (event) => event.preventDefault(), { once: true });
      link.click();
      const closedBeforeReopening = !menu.hasAttribute("data-open");
      toggle.click();
      await new Promise<void>((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0)));
      return { calls, closedBeforeReopening, insideMenu: menu.contains(document.activeElement) };
    } finally {
      target.focus = focus;
    }
  });
  expect(result).toEqual({ calls: 0, closedBeforeReopening: true, insideMenu: true });
  await expect(menu).toHaveAttribute("data-open", "");
  await expect(page.locator("main")).toHaveAttribute("inert", "");
  await page.keyboard.press("Escape");
  await expect(menu).not.toHaveAttribute("data-open", "");
  await expect(page.locator("main")).not.toHaveAttribute("inert");
  await expect(page.getByRole("button", { name: "Menu" })).toBeFocused();
});

test("modified and cancelled mobile navigation leaves the original overlay intact", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 650 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const menu = page.locator("[data-menu]");
  const toggle = page.locator("[data-menu-toggle]");
  const main = page.locator("main");
  await expect(page.locator("[data-site-header]")).toHaveAttribute("data-menu-ready", "");
  await toggle.click();
  await expect(main).toHaveAttribute("inert", "");
  const results = await page.evaluate(async () => {
    const menu = document.querySelector<HTMLElement>("[data-menu]")!;
    const link = menu.querySelector<HTMLAnchorElement>('a[href="/#services"]')!;
    const main = document.querySelector<HTMLElement>("main")!;
    const cases: {
      event?: MouseEventInit;
      cancel?: boolean;
      target?: string;
      download?: boolean;
    }[] = [
      { event: { ctrlKey: true } },
      { event: { metaKey: true } },
      { event: { shiftKey: true } },
      { event: { altKey: true } },
      { event: { button: 1 } },
      { cancel: true },
      { target: "_blank" },
      { download: true },
    ];
    const results = [];
    for (const item of cases) {
      if (item.target) link.target = item.target;
      if (item.download) link.download = "test";
      if (item.cancel) {
        link.addEventListener("click", (event) => event.preventDefault(), { once: true });
      }
      // Suppress real new tabs and downloads only after the menu handles the event.
      document.addEventListener("click", (event) => event.preventDefault(), { once: true });
      link.dispatchEvent(
        new MouseEvent("click", { bubbles: true, cancelable: true, ...item.event }),
      );
      await new Promise<void>((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0)));
      results.push({
        open: menu.hasAttribute("data-open"),
        locked: main.inert,
        focus: document.activeElement === link,
      });
      link.removeAttribute("target");
      link.removeAttribute("download");
    }
    return results;
  });
  expect(results).toEqual(
    Array.from({ length: 8 }, () => ({ open: true, locked: true, focus: true })),
  );
  await expect(menu).toHaveAttribute("data-open", "");
  await page.keyboard.press("Escape");
  await expect(main).not.toHaveAttribute("inert");
  await expect(toggle).toBeFocused();
});

test("mobile brand home link has a real 44px target without enlarging the logo", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const brand = page.getByRole("link", { name: "The Wedding Nest — home" });
  await expect(page.locator("[data-site-header]")).toHaveAttribute("data-menu-ready", "");
  for (const width of [320, 360, 390, 430]) {
    await page.setViewportSize({ width, height: 650 });
    const geometry = await brand.evaluate((element) => {
      const rect = element.getBoundingClientRect();
      const logo = element.querySelector("svg")!.getBoundingClientRect();
      const toggle = document.querySelector("[data-menu-toggle]")!.getBoundingClientRect();
      const x = rect.left + rect.width / 2;
      const y = rect.top + rect.height / 2;
      return {
        width: rect.width,
        height: rect.height,
        logoHeight: logo.height,
        gap: toggle.left - rect.right,
        hit: [-21, 21].every(
          (offset) => document.elementFromPoint(x, y + offset)?.closest("a") === element,
        ),
        overflow: document.documentElement.scrollWidth > innerWidth,
      };
    });
    expect(geometry.width).toBeGreaterThanOrEqual(44);
    expect(geometry.height).toBeGreaterThanOrEqual(44);
    expect(geometry.logoHeight).toBe(36);
    expect(geometry.gap).toBeGreaterThanOrEqual(8);
    expect(geometry.hit).toBe(true);
    expect(geometry.overflow).toBe(false);
  }
});

test("responsive navigation preserves keyboard focus when a control becomes hidden", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 900, height: 650 });
  await page.goto("/");
  const header = page.locator("[data-site-header]");
  const menu = page.locator("[data-menu]");
  const toggle = page.locator("[data-menu-toggle]");
  const brand = page.getByRole("link", { name: "The Wedding Nest — home" });
  const link = menu.locator('a[href="/#services"]');
  const main = page.locator("main");
  await expect(header).toHaveAttribute("data-menu-ready", "");

  await link.focus();
  await expect(link).toBeFocused();
  await page.setViewportSize({ width: 360, height: 650 });
  await expect(toggle).toBeFocused();
  await expect(menu).toHaveAttribute("inert", "");

  await page.setViewportSize({ width: 900, height: 650 });
  await expect(brand).toBeFocused();
  await expect(menu).not.toHaveAttribute("inert");

  await page.setViewportSize({ width: 360, height: 650 });
  await toggle.click();
  await expect(link).toBeFocused();
  await expect(main).toHaveAttribute("inert", "");
  await page.setViewportSize({ width: 900, height: 650 });
  await expect(link).toBeFocused();
  await expect(main).not.toHaveAttribute("inert");
  await expect(menu).not.toHaveAttribute("data-open", "");

  const action = main.locator("a[href]").first();
  await action.focus();
  await expect(action).toBeFocused();
  await page.setViewportSize({ width: 360, height: 650 });
  await expect(menu).toHaveAttribute("inert", "");
  await expect(action).toBeFocused();
});
