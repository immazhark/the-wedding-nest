import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { expect, test } from "@playwright/test";

test("mobile navigation remains usable when page modules and the header script fail", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 500 });
  let removedModules = 0;
  let removedHeaderScript = 0;
  await page.route("**/*", async (route) => {
    if (route.request().resourceType() !== "document") {
      await route.continue();
      return;
    }
    // Firefox asks for zstd, which Playwright's fetch cannot decode; gzip works in every engine.
    const response = await route.fetch({
      headers: { ...route.request().headers(), "accept-encoding": "gzip" },
    });
    const html = await response.text();
    // Astro can inline small modules at build time. Disable both forms of module execution,
    // without disabling the separate inline layout marker or the rest of the document.
    // The header's own classic inline script (runs before first paint) is removed too.
    const body = html
      .replace(/<script\b[^>]*\btype=["']module["'][^>]*>[\s\S]*?<\/script>/gi, () => {
        removedModules++;
        return "";
      })
      .replace(/<script>(?:(?!<\/script>)[\s\S])*data-menu-toggle[\s\S]*?<\/script>/, () => {
        removedHeaderScript++;
        return "";
      });
    await route.fulfill({ response, body });
  });
  await page.goto("/");
  expect(removedModules).toBeGreaterThan(0);
  expect(removedHeaderScript).toBe(1);

  // The inline layout marker still executes, but the header module never initializes.
  await expect(page.locator("html")).toHaveClass(/\bjs\b/);
  const header = page.locator("[data-site-header]");
  const nav = page.getByRole("navigation", { name: "Primary" });
  await expect(header).not.toHaveAttribute("data-menu-ready", "");
  await expect(page.getByRole("button", { name: "Menu" })).toBeHidden();
  await expect(nav.getByRole("link", { name: "Services" })).toBeVisible();
  await expect(nav.getByRole("link", { name: "Plan your event" })).toBeVisible();
  await expect(header).toHaveCSS("position", "static");

  await nav.getByRole("link", { name: "Services" }).click();
  await expect(page).toHaveURL(/#services$/);
});

test("the mobile header is collapsed and working even when page modules fail", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 500 });
  await page.route("**/*", async (route) => {
    if (route.request().resourceType() !== "document") return route.continue();
    // Firefox asks for zstd, which Playwright's fetch cannot decode; gzip works in every engine.
    const response = await route.fetch({
      headers: { ...route.request().headers(), "accept-encoding": "gzip" },
    });
    const body = (await response.text()).replace(
      /<script\b[^>]*\btype=["']module["'][^>]*>[\s\S]*?<\/script>/gi,
      "",
    );
    await route.fulfill({ response, body });
  });
  await page.goto("/");
  await expect(page.locator("[data-site-header]")).toHaveAttribute("data-menu-ready", "");
  await page.getByRole("button", { name: "Menu" }).click();
  await expect(
    page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: "Services" }),
  ).toBeVisible();
});

// A slow connection can paint the header before its script arrives: the menu must not flash open.
test("the mobile menu stays closed while the page is still arriving", async ({ page, baseURL }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  let finish = () => {};
  const paused = new Promise<void>((resolve) => (finish = resolve));
  const server = createServer(async (request, response) => {
    const upstream = await fetch(new URL(request.url!, baseURL));
    const body = Buffer.from(await upstream.arrayBuffer());
    response.setHeader("content-type", upstream.headers.get("content-type") ?? "");
    if (request.url !== "/") {
      response.end(body);
      return;
    }
    const cut = body.indexOf("</nav>") + "</nav>".length;
    response.write(body.subarray(0, cut));
    await paused;
    response.end(body.subarray(cut));
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  try {
    await page.goto(`http://127.0.0.1:${(server.address() as AddressInfo).port}/`, {
      waitUntil: "commit",
    });
    const header = page.locator("[data-site-header]");
    const services = page.locator("#site-menu").getByText("Services", { exact: true });
    await expect(header.locator("a").first()).toBeVisible();
    await expect(services).toBeAttached();
    await expect(services).toBeHidden();
    const before = (await header.boundingBox())!.height;
    finish();
    await expect(header).toHaveAttribute("data-menu-ready", "");
    await expect(services).toBeHidden();
    expect((await header.boundingBox())!.height).toBeCloseTo(before, 0);
  } finally {
    finish();
    server.closeAllConnections();
    server.close();
  }
});

test("the phone menu button stays on screen when text is enlarged to 200%", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  for (const path of ["/", "/services/nikah-decoration-hyderabad/"]) {
    await page.goto(path);
    const logo = page.locator("[data-site-header] a svg").first();
    const normal = (await logo.boundingBox())!;
    expect(normal.height).toBeCloseTo(36, 0);
    await page.evaluate(() => (document.documentElement.style.fontSize = "200%"));
    const button = (await page.locator("[data-menu-toggle]").boundingBox())!;
    expect(button.x + button.width, path).toBeLessThanOrEqual(360);
  }
});
