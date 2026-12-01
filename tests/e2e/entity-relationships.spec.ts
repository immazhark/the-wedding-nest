import { expect, test } from "@playwright/test";

test("published service markup connects page, service and verified publisher", async ({ page }) => {
  await page.goto("/services/hyderabadi-wedding-catering/");
  const docs = await page.locator('script[type="application/ld+json"]').allTextContents();
  expect(docs).toHaveLength(4);
  const [organization, graph, service, breadcrumbs] = docs.map((doc) => JSON.parse(doc));
  const [website, webPage] = graph["@graph"];
  const canonical = await page.locator('link[rel="canonical"]').getAttribute("href");
  expect(webPage.url).toBe(canonical);
  expect(webPage.name).toBe(await page.title());
  expect(webPage.publisher["@id"]).toBe(organization["@id"]);
  expect(webPage.isPartOf["@id"]).toBe(website["@id"]);
  expect(service.mainEntityOfPage["@id"]).toBe(webPage["@id"]);
  expect(service.provider["@id"]).toBe(organization["@id"]);
  const trail = page.getByRole("navigation", { name: "Breadcrumb", exact: true });
  await expect(trail.getByRole("link", { name: "Home", exact: true })).toHaveAttribute("href", "/");
  await expect(trail.locator('[aria-current="page"]')).toHaveText(
    await page.getByRole("heading", { level: 1 }).innerText(),
  );
  expect(breadcrumbs["@type"]).toBe("BreadcrumbList");
  expect(breadcrumbs.itemListElement.map((item: { name: string }) => item.name)).toEqual(
    (await trail.locator("li").allTextContents()).map((text) => text.trim()),
  );
  expect(breadcrumbs.itemListElement[1].item).toBe(canonical);
  for (const node of [organization, website, webPage, service]) {
    for (const key of ["aggregateRating", "review", "offers", "priceRange"]) {
      expect(node).not.toHaveProperty(key);
    }
  }
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex, nofollow");
});

test.describe("editorial breadcrumb navigation without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("the parent link remains usable and the current page wraps at narrow widths", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto("/services/hyderabadi-wedding-catering/");
    const trail = page.getByRole("navigation", { name: "Breadcrumb", exact: true });
    const home = trail.getByRole("link", { name: "Home", exact: true });
    await expect(trail.locator('[aria-current="page"]')).toBeVisible();
    const box = await home.boundingBox();
    expect(box?.height).toBeGreaterThanOrEqual(44);
    expect(box?.width).toBeGreaterThanOrEqual(44);
    const currentBox = await trail.locator("li").last().boundingBox();
    expect(box).not.toBeNull();
    expect(currentBox).not.toBeNull();
    if (box && currentBox) expect(box.x + box.width).toBeLessThanOrEqual(currentBox.x);
    expect(await trail.evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true);
    await home.focus();
    await expect(home).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(new URL("/", page.url()).href);
  });
});

test("error document is not described as a canonical content page", async ({ page }) => {
  await page.goto("/404.html");
  const docs = await page.locator('script[type="application/ld+json"]').allTextContents();
  expect(docs).toHaveLength(1);
  expect(JSON.parse(docs[0]!)["@type"]).toBe("Organization");
});
