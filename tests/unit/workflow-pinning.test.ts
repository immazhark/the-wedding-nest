import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const dir = ".github/workflows";
const files = readdirSync(dir).filter((f) => /\.ya?ml$/.test(f));

describe("workflow supply chain", () => {
  for (const file of files) {
    const text = readFileSync(`${dir}/${file}`, "utf8");
    it(`${file} pins every action to a full commit SHA`, () => {
      const uses = [...text.matchAll(/uses:\s*["']?([^\s"']+)/g)].map((m) => m[1]);
      expect(uses.length).toBeGreaterThan(0);
      for (const u of uses) expect(u).toMatch(/@[0-9a-f]{40}$/);
    });
    it(`${file} declares permissions and does not persist checkout credentials`, () => {
      expect(text).toMatch(/^permissions:\n\s+contents: read/m);
      const checkouts = text.match(/actions\/checkout@/g)?.length ?? 0;
      expect(text.match(/persist-credentials: false/g)?.length ?? 0).toBe(checkouts);
    });
  }
});
