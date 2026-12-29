import { readFileSync } from "node:fs";
import { parseConfigFileTextToJson } from "typescript";
import { describe, expect, it } from "vitest";
import { assertIndexableRelease } from "../../src/lib/site/release";

const approved = {
  indexable: true,
  publicRelease: "true",
  enquiriesEnabled: "false",
  turnstileSiteKey: "",
};
const isolated = { workers_dev: false, preview_urls: false };

describe("indexable release boundary", () => {
  it("leaves default nonindexable previews unchanged", () => {
    expect(() => assertIndexableRelease({ ...approved, indexable: false }, {})).not.toThrow();
  });

  it("keeps production off preview hosts, and staging on its own", () => {
    const { config } = parseConfigFileTextToJson(
      "wrangler.jsonc",
      readFileSync("wrangler.jsonc", "utf8"),
    );
    expect(() => assertIndexableRelease(approved, config)).not.toThrow();
    // Wrangler environments inherit both keys, so staging must set its own address. Its version
    // addresses stay off: they keep every earlier build public (owner, 30 Dec 2026).
    expect(config.env.staging).toMatchObject({ workers_dev: true, preview_urls: false });
  });

  it("requires a separately approved public release", () => {
    expect(() =>
      assertIndexableRelease({ ...approved, publicRelease: undefined }, isolated),
    ).toThrow(/public release/i);
  });

  it.each([
    {},
    { workers_dev: true, preview_urls: false },
    { workers_dev: false, preview_urls: true },
    { workers_dev: false },
  ])("rejects indexable assets reachable on preview hosts: %j", (config) => {
    expect(() => assertIndexableRelease(approved, config)).toThrow(/preview hosts/i);
  });

  it.each([
    "1x00000000000000000000AA",
    "2x00000000000000000000AB",
    "1x00000000000000000000BB",
    "2x00000000000000000000BB",
    "3x00000000000000000000FF",
  ])("never makes fictional-data intake indexable for %s", (turnstileSiteKey) => {
    expect(() =>
      assertIndexableRelease(
        {
          ...approved,
          enquiriesEnabled: "true",
          turnstileSiteKey,
        },
        isolated,
      ),
    ).toThrow(/test environment/i);
  });

  it("permits an explicitly public, isolated brochure without enabling intake", () => {
    expect(() => assertIndexableRelease(approved, isolated)).not.toThrow();
  });
});
