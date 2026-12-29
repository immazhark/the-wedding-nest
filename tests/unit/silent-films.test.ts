import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Films are published without sound (owner, 30 Dec 2026). Muting the player is not enough:
// the file itself must hold no audio track. In MP4, every track names its type in an hdlr box.
const tracks = (file: string) =>
  [...readFileSync(file, "latin1").matchAll(/hdlr[^]{8}(vide|soun)/g)].map((m) => m[1]);

describe("published films", () => {
  for (const file of readdirSync("public/media").filter((name) => name.endsWith(".mp4"))) {
    it(`${file} holds one video track and no audio track`, () => {
      expect(tracks(`public/media/${file}`)).toEqual(["vide"]);
    });
  }
});
