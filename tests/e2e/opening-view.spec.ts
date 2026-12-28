import { expect, test, type Page } from "@playwright/test";

// Owner direction, 28 Dec 2026: every page opens complete on one screen, close under the header,
// with one breadcrumb design and arrows centred in their circles.
const SERVICES = {
  "nikah-decoration-hyderabad": "Décor, florals & staging",
  "hyderabadi-wedding-catering": "Catering & menus",
  "mehndi-artist-hyderabad": "Mehendi artist",
  "non-bridal-makeup-beauty-hyderabad": "Non-Bridal Makeup & Beauty",
  "trousseau-packing-hyderabad": "Gifts, favours & trousseau packing",
  "venue-coordination-hyderabad": "Venue coordination",
  "wedding-cars-hyderabad": "Cars & guest transport",
  "guest-hospitality-hyderabad": "Guest hospitality",
  "wedding-photography-videography": "Photography & film",
};
const TRAILS: Record<string, string> = {
  ...Object.fromEntries(Object.entries(SERVICES).map(([s, name]) => [`/services/${s}/`, name])),
  "/plan-your-event/": "Plan your event",
  "/privacy/": "Privacy",
};
// Visible page area on a small laptop, common desktops, a tablet and the owner's two phones.
const SCREENS = [
  [1366, 625],
  [1536, 730],
  [1920, 940],
  [768, 950],
  [412, 738],
  [393, 670],
] as const;

test.skip(({ isMobile }) => isMobile, "Screen sizes are set explicitly");
test.beforeEach(({ page }) => page.emulateMedia({ reducedMotion: "reduce" }));

const opening = (page: Page) =>
  page.evaluate(() => {
    const header = document.querySelector("[data-site-header]")!.getBoundingClientRect();
    const hero = document.querySelector(".grand-stage, .svc-hero, .page-hero")!;
    const words = [...hero.querySelectorAll("h1, p, a")].map((e) => e.getBoundingClientRect());
    return {
      // Measured from the header, so the notice on preview builds does not count.
      gap: Math.min(...words.map((r) => r.top)) - header.bottom,
      words: Math.max(...words.map((r) => r.bottom)) - header.bottom,
      hero: hero.getBoundingClientRect().bottom - header.bottom,
      room: innerHeight - header.height,
      sideways: document.documentElement.scrollWidth > innerWidth,
    };
  });

for (const path of ["/", ...Object.keys(TRAILS)])
  test(`${path} opens complete on one screen`, async ({ page }) => {
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);
    for (const [width, height] of SCREENS) {
      await page.setViewportSize({ width, height });
      const at = `${width}x${height}`;
      const o = await opening(page);
      expect(o.words, `${at}: words and buttons visible`).toBeLessThanOrEqual(o.room);
      if (path === "/" || (await page.locator(".svc-hero-split, .svc-hero-full").count()))
        expect(Math.abs(o.hero - o.room), `${at}: opening fills the screen`).toBeLessThanOrEqual(2);
      if (width < 480 && !(await page.locator(".svc-hero-split").count()))
        expect(o.gap, `${at}: gap under the header`).toBeLessThanOrEqual(40);
      expect(o.sideways, at).toBe(false);
    }
  });

test("breadcrumbs are short and look the same on every page", async ({ page }) => {
  await page.setViewportSize({ width: 393, height: 670 });
  const looks = new Set<string>();
  const places = new Set<string>();
  for (const [path, name] of Object.entries(TRAILS)) {
    await page.goto(path);
    const trail = page.getByRole("navigation", { name: "Breadcrumb", exact: true });
    await expect(trail.locator('[aria-current="page"]')).toHaveText(name);
    looks.add(
      await trail.evaluate((nav) => {
        const s = getComputedStyle(nav);
        const [home, current] = [...nav.querySelectorAll("a, span")].map((e) => {
          const c = getComputedStyle(e);
          return [c.color, c.fontSize, c.fontWeight, c.letterSpacing].join();
        });
        const { height, left } = nav.getBoundingClientRect();
        return JSON.stringify([s.backgroundColor, home, current, height, left]);
      }),
    );
    // On a wide screen it also sits in exactly the same place.
    await page.setViewportSize({ width: 1366, height: 768 });
    const header = (await page.locator("[data-site-header]").boundingBox())!;
    const box = (await trail.boundingBox())!;
    places.add(`${Math.round(box.x)},${Math.round(box.y - header.y - header.height)}`);
    await page.setViewportSize({ width: 393, height: 670 });
  }
  expect([...looks]).toHaveLength(1);
  expect([...places]).toHaveLength(1);
});

test("every arrow sits in the centre of its circle", async ({ page }) => {
  for (const path of ["/", "/services/nikah-decoration-hyderabad/"]) {
    await page.goto(path);
    const offsets = await page
      .locator(".btn-grand-chip, .btn .arrow, .door-arrow, .menu-rail-arrow")
      .evaluateAll((chips) =>
        chips.map((chip) => {
          const probe = document.createElement("i");
          probe.style.cssText = "grid-area:1/1;place-self:center;width:1px;height:1px";
          chip.append(probe);
          const c = chip.getBoundingClientRect();
          const p = probe.getBoundingClientRect();
          probe.remove();
          return Math.hypot(
            p.x + p.width / 2 - c.x - c.width / 2,
            p.y + p.height / 2 - c.y - c.height / 2,
          );
        }),
      );
    expect(offsets.length).toBeGreaterThan(0);
    expect(Math.max(...offsets)).toBeLessThanOrEqual(0.75);
  }
});
