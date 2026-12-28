import { expect, test } from "@playwright/test";

// axe cannot judge text over a photograph, so measure it: hide the words, then compare the real
// pixels behind every line with the text colour (WCAG 2.2 AA, text shadows not counted).
const HEROES = [
  { path: "/", copy: ".grand-copy" },
  { path: "/services/nikah-decoration-hyderabad/", copy: ".svc-hero-copy" },
];

for (const { path, copy } of HEROES) {
  for (const width of [320, 412, 768, 1440]) {
    test(`hero text on ${path} meets AA over the photograph at ${width}px`, async ({
      page,
      isMobile,
    }) => {
      test.skip(isMobile, "Width matrix is set explicitly on desktop Chromium");
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.setViewportSize({ width, height: 900 });
      await page.goto(path);
      const lines = await page.locator(copy).evaluate(async (root) => {
        await document.fonts.ready;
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
      const height = Math.ceil(Math.max(...lines.map((l) => l.y + l.h)));
      const shot = await page.screenshot({
        fullPage: true,
        scale: "css",
        clip: { x: 0, y: 0, width, height },
      });
      const failing = await page.evaluate(
        async ({ png, lines }) => {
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
              Math.max(0, Math.round(x)),
              Math.round(y),
              Math.round(w),
              Math.round(h),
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
        { png: shot.toString("base64"), lines },
      );
      // Allow isolated specular points (a lamp or crystal), never a patch of a line.
      expect(Math.max(...failing)).toBeLessThan(0.01);
    });
  }
}
