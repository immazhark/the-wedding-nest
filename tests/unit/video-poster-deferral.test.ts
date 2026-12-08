import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// A <video poster> is fetched at load even with preload="none"; the lazy <img> underneath
// already shows the same poster, so the attribute only adds an eager request (audit E04).
describe("loop video posters", () => {
  for (const file of ["src/components/media/LoopFilm.astro", "src/pages/index.astro"]) {
    it(`${file} leaves poster loading to the lazy img`, () => {
      const videos = readFileSync(file, "utf8").match(/<video[\s\S]*?>/g) ?? [];
      expect(videos.length).toBeGreaterThan(0);
      for (const tag of videos) expect(tag).not.toMatch(/\sposter=/);
    });
  }
});
