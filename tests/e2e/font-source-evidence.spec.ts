import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { expect, test } from "@playwright/test";

const sources = [
  { family: "fraunces", file: "fraunces-latin-opsz-normal.woff2" },
  // Home needs only the accent letters; the broad italic subset loads on pages with other italic text.
  {
    family: "fraunces",
    file: "fraunces-latin-opsz-italic.woff2",
    served: "fraunces-accent-italic",
  },
  { family: "instrument-sans", file: "instrument-sans-latin-wght-normal.woff2" },
] as const;

test("retain exact installed font sources for offline optimization research", async ({
  page,
  baseURL,
}, testInfo) => {
  test.skip(
    !process.env["CI"] ||
      process.env["E2E_TARGET"] === "workerd" ||
      !!process.env["PLAYWRIGHT_BASE_URL"] ||
      testInfo.project.name !== "desktop",
    "Collect once in the public repository's built-preview CI report",
  );

  await page.goto("/", { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  const paths = await page.evaluate(() =>
    performance.getEntriesByType("resource").map((entry) => new URL(entry.name).pathname),
  );

  const manifest = [];
  const licenses = new Set<string>();
  for (const source of sources) {
    const stem = "served" in source ? source.served : source.file.replace(/\.woff2$/, "");
    const selected = paths.filter(
      (path) => path.startsWith(`/_astro/${stem}.`) && path.endsWith(".woff2"),
    );
    expect(selected, `${stem} must be fetched exactly once`).toHaveLength(1);
    const root = join(process.cwd(), "node_modules", "@fontsource-variable", source.family);
    // The site serves the subset derived from the installed source (docs/qa/FONT-SUBSET.md).
    const installed = await readFile(
      join(
        process.cwd(),
        "src",
        "assets",
        "fonts",
        "served" in source
          ? `${source.served}.woff2`
          : source.file.replace(/\.woff2$/, ".subset.woff2"),
      ),
    );
    expect(installed.subarray(0, 4).toString("ascii")).toBe("wOF2");
    const response = await page.request.get(new URL(selected[0]!, baseURL!).href, {
      maxRedirects: 0,
    });
    expect(response.ok()).toBe(true);
    const served = await response.body();
    expect(served.equals(installed), `${stem} served bytes must match the committed subset`).toBe(
      true,
    );
    await response.dispose();

    const metadata = JSON.parse(await readFile(join(root, "package.json"), "utf8")) as {
      version: string;
      license: string;
    };
    expect(metadata.license).toBe("OFL-1.1");
    if (!licenses.has(source.family)) {
      const license = await readFile(join(root, "LICENSE"));
      expect(license.toString("utf8")).toContain("SIL OPEN FONT LICENSE");
      await testInfo.attach(`${source.family}-license`, {
        body: license,
        contentType: "text/plain",
      });
      licenses.add(source.family);
    }
    await testInfo.attach(source.file, { body: installed, contentType: "font/woff2" });
    manifest.push({
      file: source.file,
      package: `@fontsource-variable/${source.family}`,
      version: metadata.version,
      license: metadata.license,
      path: selected[0],
      bytes: installed.length,
      sha256: createHash("sha256").update(installed).digest("hex"),
    });
  }
  await testInfo.attach("font-source-provenance", {
    body: JSON.stringify(manifest, null, 2),
    contentType: "application/json",
  });
});
