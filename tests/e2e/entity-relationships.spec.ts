import { expect, test } from "@playwright/test";

test("published service markup connects page, service and verified publisher", async ({ page }) => {
  await page.goto("/services/hyderabadi-wedding-catering/");
  const docs = await page.locator('script[type="application/ld+json"]').allTextContents();
  expect(docs).toHaveLength(3);
  const [organization, graph, service] = docs.map((doc) => JSON.parse(doc));
  const [website, webPage] = graph["@graph"];
  const canonical = await page.locator('link[rel="canonical"]').getAttribute("href");
  expect(webPage.url).toBe(canonical);
  expect(webPage.name).toBe(await page.title());
  expect(webPage.publisher["@id"]).toBe(organization["@id"]);
  expect(webPage.isPartOf["@id"]).toBe(website["@id"]);
  expect(service.mainEntityOfPage["@id"]).toBe(webPage["@id"]);
  expect(service.provider["@id"]).toBe(organization["@id"]);
  for (const node of [organization, website, webPage, service]) {
    for (const key of ["aggregateRating", "review", "offers", "priceRange"]) {
      expect(node).not.toHaveProperty(key);
    }
  }
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex, nofollow");
});

test("error document is not described as a canonical content page", async ({ page }) => {
  await page.goto("/404.html");
  const docs = await page.locator('script[type="application/ld+json"]').allTextContents();
  expect(docs).toHaveLength(1);
  expect(JSON.parse(docs[0]!)["@type"]).toBe("Organization");
});
