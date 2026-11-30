import { expect, test } from "@playwright/test";

const baselineBytes = 71_852;

test("public base stylesheet is smaller with application-only utility detection", async ({
  page,
}) => {
  test.skip(
    !!process.env["E2E_TARGET"] || !!process.env["PLAYWRIGHT_BASE_URL"],
    "Compare the same built-preview measurement profile as the baseline",
  );
  await page.goto("/", { waitUntil: "networkidle" });
  const resources = await page.evaluate(() =>
    (performance.getEntriesByType("resource") as PerformanceResourceTiming[])
      .filter((entry) => /\/_astro\/BaseLayout\.[^/]+\.css$/.test(new URL(entry.name).pathname))
      .map((entry) => ({
        pathname: new URL(entry.name).pathname,
        encodedBytes: entry.encodedBodySize,
        decodedBytes: entry.decodedBodySize,
      })),
  );
  await test.info().attach("base-stylesheet-source-scope", {
    body: JSON.stringify({ baselineBytes, resources }, null, 2),
    contentType: "application/json",
  });
  expect(resources).toHaveLength(1);
  expect(resources[0]!.decodedBytes).toBeGreaterThan(0);
  expect(resources[0]!.decodedBytes).toBeLessThan(baselineBytes);
});
