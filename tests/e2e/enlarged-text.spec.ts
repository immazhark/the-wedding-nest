import { expect, test } from "@playwright/test";

// The strict CSP would refuse the injected text size.
test.use({ viewport: { width: 360, height: 740 }, bypassCSP: true });
test.skip(({ isMobile }) => !isMobile, "Phone layout");

for (const path of [
  "/",
  "/plan-your-event/",
  "/privacy/",
  "/services/hyderabadi-wedding-catering/",
  "/services/venue-coordination-hyderabad/",
]) {
  test(`text at 200 % stays on a 360 px screen: ${path}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(path);
    await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
    await page.evaluate(() => document.fonts.ready);
    const cut = await page.evaluate(() => {
      const width = document.documentElement.clientWidth;
      const texts = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      const cut: string[] = [];
      while (texts.nextNode()) {
        const el = texts.currentNode.parentElement;
        const text = texts.currentNode.textContent?.trim();
        // The film rail scrolls sideways by design; screen-reader text is not drawn.
        if (!text || !el || el.closest(".sr-only, .film-desc, [aria-hidden='true']")) continue;
        if (!el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) continue;
        const range = document.createRange();
        range.selectNodeContents(texts.currentNode);
        if (range.getBoundingClientRect().right > width + 1) cut.push(text.slice(0, 50));
      }
      return cut;
    });
    expect(cut).toEqual([]);
  });
}

test("text at 200 % on a 320 px screen: no sideways scroll, menu button and choices stay whole", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/plan-your-event/");
  await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
  await page.evaluate(() => document.fonts.ready);
  const seen = await page.evaluate(() => {
    const box = (node: Node) => {
      const range = document.createRange();
      range.selectNodeContents(node);
      return range.getBoundingClientRect();
    };
    const root = document.documentElement;
    return {
      sideways: root.scrollWidth - root.clientWidth,
      menuRight: document.querySelector("[data-menu-toggle]")!.getBoundingClientRect().right,
      outsideCard: [...document.querySelectorAll(".choice-label")]
        .filter((el) => el.checkVisibility())
        .filter((el) => box(el).right > el.closest(".choice")!.getBoundingClientRect().right)
        .map((el) => el.textContent?.trim()),
      homeCrumbLines: Math.round(
        box(document.querySelector('nav[aria-label="Breadcrumb"] a')!).height /
          parseFloat(
            getComputedStyle(document.querySelector('nav[aria-label="Breadcrumb"] a')!).lineHeight,
          ),
      ),
    };
  });
  expect(seen).toEqual({
    sideways: 0,
    menuRight: expect.any(Number),
    outsideCard: [],
    homeCrumbLines: 1,
  });
  expect(seen.menuRight).toBeLessThanOrEqual(320);
});
