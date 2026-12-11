import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { readFileSync } from "node:fs";
import { publishedStorySlugs, publishedServiceSlugs } from "../support/publication-records";

// This file runs only in the isolated synthetic-fixture build. The files and
// their source records are never committed or deployed to TWN public Workers.
const SERVICE = "/services/guest-hospitality-hyderabad/";
const STORY = "/stories/ci-test-only-walima/";

test("approved service template renders a useful, accessible and linked page", async ({ page }) => {
  const response = await page.goto(SERVICE);
  expect(response?.status()).toBe(200);
  const record = JSON.parse(
    readFileSync("src/content/services/guest-hospitality-hyderabad.json", "utf8"),
  );
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(record.title);
  // Gallery, details and closing invitation: three sections, each with one level-2 heading.
  await expect(page.locator("main article").getByRole("heading", { level: 2 })).toHaveCount(3);
  await expect(page.getByRole("link", { name: "Begin planning" })).toHaveAttribute(
    "href",
    "/plan-your-event/?service=hospitality",
  );
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex, nofollow");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    "https://theweddingnest.in" + SERVICE,
  );
});

test("service page (gallery included) loads with no console errors or CSP violations", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(SERVICE, { waitUntil: "networkidle" });
  expect(errors).toEqual([]);
});

test("service gallery opens a keyboard-operable lightbox with described photographs", async ({
  page,
}) => {
  await page.goto(SERVICE);
  const tiles = page.locator("[data-gallery-open]");
  const total = await tiles.count();
  expect(total).toBeGreaterThanOrEqual(5);
  await tiles.first().click();
  const dialog = page.locator("dialog[data-lightbox]");
  await expect(dialog).toBeVisible();
  expect(((await dialog.locator("img").getAttribute("alt")) ?? "").length).toBeGreaterThan(12);
  await page.keyboard.press("ArrowRight");
  await expect(dialog.locator("[data-lightbox-caption]")).toContainText(`2 of ${total}`);
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(tiles.first()).toBeFocused();
});

test("the service gallery container paints no background of its own", async ({ page }) => {
  // The home page's .gallery section gradient must not leak into the service gallery grid.
  await page.goto(SERVICE);
  const bg = await page
    .locator("[data-gallery]")
    .evaluate((el) => getComputedStyle(el).backgroundImage);
  expect(bg).toBe("none");
});

test("every enlarged photograph fits one screen without scrolling", async ({ page }) => {
  for (const [width, height] of [
    [390, 700],
    [1280, 720],
  ] as const) {
    await page.setViewportSize({ width, height });
    await page.goto(SERVICE);
    const tiles = page.locator("[data-gallery-open]");
    const total = await tiles.count();
    await tiles.first().click();
    const dialog = page.locator("dialog[data-lightbox]");
    await expect(dialog).toBeVisible();
    for (let i = 0; i < total; i++) {
      const photo = dialog.locator("img");
      await photo.evaluate((img: HTMLImageElement) => img.decode());
      const box = (await photo.boundingBox())!;
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.y).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(width + 0.5);
      expect(box.y + box.height).toBeLessThanOrEqual(height + 0.5);
      // The photograph is centred in the space between the top bar and the caption.
      const stage = (await dialog.locator("[data-lightbox-stage]").boundingBox())!;
      const above = box.y - (stage.y + 64);
      const below = stage.y + stage.height - (box.y + box.height);
      expect(Math.abs(above - below)).toBeLessThanOrEqual(2);
      const scrolls = await dialog.evaluate((d) => d.scrollHeight > d.clientHeight + 1);
      expect(scrolls).toBe(false);
      await page.keyboard.press("ArrowRight");
    }
    await page.keyboard.press("Escape");
  }
});

test("gallery returns focus to the invoking tile after activation without prior focus", async ({
  page,
}) => {
  await page.goto(SERVICE);
  const tiles = page.locator("[data-gallery-open]");
  const opener = tiles.nth(1);
  const dialog = page.locator("dialog[data-lightbox]");
  await tiles.first().focus();
  await expect(tiles.first()).toBeFocused();
  await opener.evaluate((element) => (element as HTMLAnchorElement).click());
  await expect(dialog).toBeVisible();
  await page.keyboard.press("ArrowLeft");
  await expect(dialog.locator("[data-lightbox-caption]")).toContainText("1 of ");
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(opener).toBeFocused();

  await tiles.first().focus();
  await opener.evaluate((element) => (element as HTMLAnchorElement).click());
  await dialog.locator("[data-lightbox-close]").click();
  await expect(dialog).toBeHidden();
  await expect(opener).toBeFocused();
});

test.describe("service gallery without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("photographs remain explorable through genuine image links", async ({ page, request }) => {
    await page.goto(SERVICE);
    const tile = page.locator("a[data-gallery-open]").first();
    await expect(tile).toHaveAccessibleName(/View larger: .+/);
    const href = await tile.getAttribute("href");
    expect(href).toMatch(/^\/_astro\/.+\.(?:avif|webp|jpe?g|png)$/);
    const destination = new URL(href!, page.url()).href;
    await tile.click();
    await expect(page).toHaveURL(destination);
    const response = await request.get(destination);
    expect(response.ok()).toBe(true);
    expect(response.headers()["content-type"]).toMatch(/^image\//);
  });
});

test("approved story template renders only its released fixture photographs", async ({ page }) => {
  const response = await page.goto(STORY);
  expect(response?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "CI-only synthetic Walima story — never publish",
  );
  const images = page.locator("article picture img");
  await expect(images).toHaveCount(2);
  await expect(images.nth(0)).toHaveAttribute("alt", /synthetic/i);
  await expect(images.nth(1)).toHaveAttribute("alt", /synthetic/i);
  await expect(page.getByRole("link", { name: "Start planning" })).toHaveAttribute(
    "href",
    "/plan-your-event/?occasion=walima",
  );
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex, nofollow");
});

test("approved content is discoverable; unrelated unapproved routes remain absent", async ({
  page,
  request,
}) => {
  await page.goto("/");
  await expect(page.getByRole("link", { name: "Guest hospitality" })).toHaveAttribute(
    "href",
    SERVICE,
  );
  await expect(page.getByRole("link", { name: "Read an event story" })).toHaveAttribute(
    "href",
    `/stories/${publishedStorySlugs()[0]}/`,
  );
  const makeup = await request.get("/services/non-bridal-makeup-beauty-hyderabad/");
  expect(makeup.status()).toBe(
    publishedServiceSlugs().includes("non-bridal-makeup-beauty-hyderabad") ? 200 : 404,
  );
  expect((await request.get("/stories/unapproved-event/")).status()).toBe(404);
});

for (const path of [SERVICE, STORY]) {
  test(`${path} has a visible breadcrumb matching its canonical structured data`, async ({
    page,
  }) => {
    await page.goto(path);
    const trail = page.getByRole("navigation", { name: "Breadcrumb", exact: true });
    await expect(trail.getByRole("link", { name: "Home", exact: true })).toHaveAttribute(
      "href",
      "/",
    );
    await expect(trail.locator('[aria-current="page"]')).toHaveText(
      await page.getByRole("heading", { level: 1 }).innerText(),
    );
    const docs = await page.locator('script[type="application/ld+json"]').allTextContents();
    const breadcrumbs = docs
      .map((doc) => JSON.parse(doc))
      .find((doc) => doc["@type"] === "BreadcrumbList");
    expect(breadcrumbs.itemListElement.map((item: { name: string }) => item.name)).toEqual(
      (await trail.locator("li").allTextContents()).map((text) => text.trim()),
    );
    expect(breadcrumbs.itemListElement[1].item).toBe("https://theweddingnest.in" + path);
  });

  test(`${path} respects mobile viewport and has no serious accessibility errors`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(path);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      ),
    ).toBeLessThanOrEqual(0);
    const axe = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    const serious = axe.violations.filter((v) => ["serious", "critical"].includes(v.impact ?? ""));
    expect(serious.map((v) => v.id)).toEqual([]);
  });
}

// Tablet and in-between widths: no horizontal overflow and every released photograph stays inside the viewport.
for (const path of [SERVICE, STORY]) {
  for (const width of [320, 768, 820, 1024, 1280]) {
    test(`${path} fits a ${width}px-wide viewport`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto(path);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        ),
      ).toBeLessThanOrEqual(0);
      const overflowing = await page.evaluate(
        () =>
          [...document.querySelectorAll("article img")].filter(
            (img) => img.getBoundingClientRect().right > document.documentElement.clientWidth + 1,
          ).length,
      );
      expect(overflowing).toBe(0);
    });
  }
}

const GALLERY_COPY = [
  ["nikah-decoration-hyderabad", "From the doorway to the stage", "Explore décor"],
  ["mehndi-artist-hyderabad", "The patterns, up close", "Explore henna"],
  ["trousseau-packing-hyderabad", "The details of each gift", "Explore the details"],
  ["guest-hospitality-hyderabad", "A place for every guest", "Explore table settings"],
  ["wedding-photography-videography", "Portraits and ceremony details", "Explore the imagery"],
] as const;

for (const [slug, heading, action] of GALLERY_COPY) {
  test(`${slug} presents specific gallery copy without an ownership claim`, async ({ page }) => {
    await page.goto(`/services/${slug}/`);
    const gallery = page.getByRole("region", { name: heading, exact: true });
    await expect(gallery.getByRole("heading", { name: heading, exact: true })).toBeVisible();
    await expect(gallery).not.toContainText(/our own events|our photography/i);
    await expect(gallery).toContainText("Select a photograph to view it larger.");
    const link = page.getByRole("link", { name: action, exact: true });
    await expect(link).toHaveAttribute("href", "#gallery");
    await expect(gallery.locator("#gallery")).toHaveCount(1);
  });
}

// All category compositions must stay usable before their copy is approved for publication.
const SERVICE_LOOKS = [
  { slug: "nikah-decoration-hyderabad", layout: "editorial", hero: "full" },
  { slug: "mehndi-artist-hyderabad", layout: "duo", hero: "split" },
  { slug: "trousseau-packing-hyderabad", layout: "mosaic", hero: "split" },
  { slug: "guest-hospitality-hyderabad", layout: "rows", hero: "split" },
  { slug: "wedding-photography-videography", layout: "duo", hero: "split" },
] as const;

for (const { slug, layout, hero } of SERVICE_LOOKS) {
  test(`${slug} preserves its composition, accessibility and lightbox`, async ({
    page,
  }, testInfo) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    await page.emulateMedia({ reducedMotion: "reduce" });
    const response = await page.goto(`/services/${slug}/`, { waitUntil: "networkidle" });
    expect(response?.status()).toBe(200);
    await expect(page.locator(`.svc-hero-${hero}`)).toBeVisible();
    if (hero === "full") {
      // An image can be bright behind text even when axe cannot sample that background.
      const breadcrumb = page.getByRole("navigation", { name: "Breadcrumb", exact: true });
      await expect(breadcrumb).toHaveAttribute("data-on-image", "true");
      await expect(breadcrumb).toHaveCSS("background-color", "rgb(22, 32, 28)");
      await expect(breadcrumb).toHaveCSS("color", "rgb(205, 191, 166)");
    }
    await expect(page.locator(`[data-gallery].gallery-${layout}`)).toBeVisible();
    const axe = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(axe.violations.filter((v) => ["serious", "critical"].includes(v.impact ?? ""))).toEqual(
      [],
    );
    await page.evaluate(() => document.fonts.ready);
    // Full-page screenshots do not reliably trigger offscreen lazy image loads.
    // Make all existing image elements eager in this review session only; production
    // loading behavior and performance measurements are deliberately untouched.
    const unavailable = await page.evaluate(async () => {
      const images = Array.from(document.images);
      for (const image of images) image.loading = "eager";
      const results = await Promise.all(
        images.map(async (image) => {
          try {
            await image.decode();
            if (image.naturalWidth > 0) return null;
          } catch {
            // Report the failing asset rather than silently capturing a blank frame.
          }
          return image.currentSrc || image.src;
        }),
      );
      return results.filter((source) => source !== null);
    });
    expect(unavailable, "All review photographs and images must decode").toEqual([]);
    await page.screenshot({
      path: testInfo.outputPath("service-composition.png"),
      fullPage: true,
      animations: "disabled",
    });
    const tiles = page.locator("[data-gallery-open]");
    await tiles.last().click();
    const dialog = page.locator("[data-lightbox]");
    await expect(dialog).toBeVisible();
    await expect(dialog.locator("[data-lightbox-caption]")).toHaveAttribute("aria-live", "polite");
    await page.keyboard.press("ArrowRight");
    await expect(dialog.locator("[data-lightbox-caption]")).toContainText(
      `1 of ${await tiles.count()}`,
    );
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(tiles.last()).toBeFocused();
    expect(errors).toEqual([]);
  });

  for (const width of [320, 390, 768, 1024, 1440]) {
    test(`${slug} clears the header and contains photographs at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 600 });
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto(`/services/${slug}/`);
      await page.evaluate(() => document.fonts.ready);
      const bounds = await page.evaluate(() => {
        const header = document.querySelector("body > header")!;
        const heading = document.querySelector("h1")!;
        return {
          overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          headerBottom: header.getBoundingClientRect().bottom,
          headingTop: heading.getBoundingClientRect().top,
          clippedPhotos: [...document.querySelectorAll("article img")].filter((image) => {
            const rect = image.getBoundingClientRect();
            return (
              rect.width <= 0 || rect.height <= 0 || rect.left < -1 || rect.right > innerWidth + 1
            );
          }).length,
        };
      });
      expect(bounds.overflow).toBeLessThanOrEqual(0);
      expect(bounds.headingTop).toBeGreaterThanOrEqual(bounds.headerBottom);
      expect(bounds.clippedPhotos).toBe(0);
    });
  }
}
