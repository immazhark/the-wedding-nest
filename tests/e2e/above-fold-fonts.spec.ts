import { expect, test } from "@playwright/test";

for (const path of ["/", "/plan-your-event/", "/services/hyderabadi-wedding-catering/"]) {
  test(`record rendered above-fold fonts on ${path}`, async ({ page, browserName }, testInfo) => {
    test.skip(
      browserName !== "chromium" ||
        !!process.env["PLAYWRIGHT_BASE_URL"] ||
        process.env["E2E_TARGET"] === "workerd",
      "Chromium-only diagnostic on the local static build; never inspect private/live data",
    );
    await page.goto(path, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    const snapshot = await page.evaluate(() => {
      const elements = new Set<Element>();
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        const node = walker.currentNode;
        const parent = node.parentElement;
        if (!parent || !node.textContent?.trim() || !parent.checkVisibility()) continue;
        const range = document.createRange();
        range.selectNodeContents(node);
        if (
          [...range.getClientRects()].some(
            (r) =>
              r.width > 0 &&
              r.height > 0 &&
              r.bottom > 0 &&
              r.right > 0 &&
              r.top < innerHeight &&
              r.left < innerWidth,
          )
        )
          elements.add(parent);
      }
      const selector = (element: Element) => {
        const parts: string[] = [];
        let current: Element | null = element;
        while (current && current !== document.documentElement) {
          const parent: Element | null = current.parentElement;
          if (!parent) break;
          parts.unshift(
            `${current.localName}:nth-child(${[...parent.children].indexOf(current) + 1})`,
          );
          current = parent;
        }
        return `html > ${parts.join(" > ")}`;
      };
      return {
        viewport: { width: innerWidth, height: innerHeight, devicePixelRatio },
        elements: [...elements].map((element) => {
          const style = getComputedStyle(element);
          return {
            selector: selector(element),
            family: style.fontFamily,
            weight: style.fontWeight,
            style: style.fontStyle,
          };
        }),
        resources: (performance.getEntriesByType("resource") as PerformanceResourceTiming[])
          .filter((r) => /\.woff2?(?:\?|$)/.test(r.name))
          .map((r) => ({ path: new URL(r.name).pathname, encodedBytes: r.encodedBodySize })),
      };
    });
    await testInfo.attach("font-viewport", {
      body: await page.screenshot(),
      contentType: "image/png",
    });
    expect(snapshot.elements.length).toBeGreaterThan(0);
    const session = await page.context().newCDPSession(page);
    const rendered = [];
    try {
      await session.send("DOM.enable");
      await session.send("CSS.enable");
      const { root } = await session.send("DOM.getDocument");
      for (const element of snapshot.elements) {
        const { nodeId } = await session.send("DOM.querySelector", {
          nodeId: root.nodeId,
          selector: element.selector,
        });
        expect(nodeId).toBeGreaterThan(0);
        const { fonts } = await session.send("CSS.getPlatformFontsForNode", { nodeId });
        rendered.push({ ...element, fonts });
      }
    } finally {
      await session.detach();
    }
    await testInfo.attach("above-fold-rendered-fonts", {
      body: JSON.stringify(
        {
          path,
          ...snapshot,
          elements: rendered,
          limitation:
            "Post-networkidle viewport intersection and Chromium platform-font usage. Element font glyph counts can include descendants/outside the viewport; resource bytes cover startup, not above-fold-only bytes or field CWV.",
        },
        null,
        2,
      ),
      contentType: "application/json",
    });
    expect(rendered.some((element) => element.fonts.some((font) => font.isCustomFont))).toBe(true);
  });
}
