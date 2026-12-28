import { expect, test } from "@playwright/test";

// axe cannot judge text over a photograph, so measure it: hide the words, then compare the real
// pixels behind every line with the text colour (WCAG 2.2 AA, text shadows not counted).
const HEROES = [
  { path: "/", copy: ".grand-copy" },
  { path: "/services/nikah-decoration-hyderabad/", copy: ".svc-hero-copy" },
];

// Real density matters: a downsampled screenshot averages bright points away.
const SCREENS = [
  [320, 568, 2],
  [360, 780, 2],
  [390, 844, 3],
  [412, 839, 2.625],
  [480, 854, 2],
  [768, 1024, 2],
  [844, 390, 3],
  [1024, 768, 1],
  [1440, 900, 1],
  [1920, 1080, 1],
] as const;

for (const [width, height, deviceScaleFactor] of SCREENS) {
  test.describe(`${width}x${height} at DPR ${deviceScaleFactor}`, () => {
    test.use({ viewport: { width, height }, deviceScaleFactor });
    for (const { path, copy } of HEROES)
      test(`hero text on ${path} meets AA over the photograph`, async ({ page, isMobile }) => {
        test.skip(isMobile, "The screen matrix is set explicitly");
        await page.emulateMedia({ reducedMotion: "reduce" });
        await page.goto(path);
        const lines = await page.locator(copy).evaluate(async (root) => {
          await document.fonts.ready;
          // Without this the screenshot can precede the photograph, and plain dark green always passes.
          const photo = root.parentElement!.querySelector("img")!;
          await photo.decode();
          const out: { x: number; y: number; w: number; h: number; color: string; need: number }[] =
            [];
          const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
          for (let node = walker.nextNode(); node; node = walker.nextNode()) {
            const element = node.parentElement!;
            if (!node.textContent?.trim() || element.closest(".btn-grand, [aria-hidden='true']"))
              continue;
            const style = getComputedStyle(element);
            const size = parseFloat(style.fontSize);
            const range = document.createRange();
            range.selectNodeContents(node);
            for (const r of range.getClientRects())
              if (r.width > 4)
                out.push({
                  x: r.x,
                  y: r.y + scrollY,
                  w: r.width,
                  h: r.height,
                  color: style.color,
                  need: size >= 24 ? 3 : 4.5,
                });
          }
          for (const e of root.querySelectorAll<HTMLElement>("*")) {
            e.style.setProperty("color", "transparent", "important");
            e.style.setProperty("text-shadow", "none", "important");
            e.style.setProperty("text-decoration-color", "transparent", "important");
          }
          return out;
        });
        expect(lines.length).toBeGreaterThan(3);
        const bottom = Math.ceil(Math.max(...lines.map((l) => l.y + l.h)));
        const shot = await page.screenshot({
          fullPage: true,
          clip: { x: 0, y: 0, width, height: bottom },
        });
        const failing = await page.evaluate(
          async ({ png, lines, scale }) => {
            const image = new Image();
            image.src = `data:image/png;base64,${png}`;
            await image.decode();
            const canvas = document.createElement("canvas");
            canvas.width = image.width;
            canvas.height = image.height;
            const context = canvas.getContext("2d", { willReadFrequently: true })!;
            const luminance = (d: Uint8ClampedArray, i: number) => {
              const f = (c: number) =>
                c / 255 <= 0.04045 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4;
              return 0.2126 * f(d[i]!) + 0.7152 * f(d[i + 1]!) + 0.0722 * f(d[i + 2]!);
            };
            return lines.map(({ x, y, w, h, color, need }) => {
              context.fillStyle = color;
              context.fillRect(0, 0, 1, 1);
              const text = luminance(context.getImageData(0, 0, 1, 1).data, 0);
              context.drawImage(image, 0, 0);
              const { data } = context.getImageData(
                Math.max(0, Math.round(x * scale)),
                Math.round(y * scale),
                Math.round(w * scale),
                Math.round(h * scale),
              );
              let bad = 0;
              for (let i = 0; i < data.length; i += 4) {
                const back = luminance(data, i);
                const ratio = (Math.max(text, back) + 0.05) / (Math.min(text, back) + 0.05);
                if (ratio < need) bad++;
              }
              return bad / (data.length / 4);
            });
          },
          { png: shot.toString("base64"), lines, scale: deviceScaleFactor },
        );
        expect(Math.max(...failing), "share of failing pixels in the worst line").toBe(0);
      });
  });
}
