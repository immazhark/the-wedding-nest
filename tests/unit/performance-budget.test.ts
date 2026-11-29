import { describe, expect, it } from "vitest";
import {
  accountedResourceBytes,
  summarizeStartupResources,
} from "../../src/lib/site/resource-budget";

describe("page transfer budget accounting", () => {
  it("counts encoded bytes even when a resource was served from browser cache", () => {
    expect(accountedResourceBytes({ transferSize: 0, encodedBodySize: 48_000 })).toBe(48_000);
  });

  it("counts transfer overhead when it exceeds encoded payload size", () => {
    expect(accountedResourceBytes({ transferSize: 10_100, encodedBodySize: 10_000 })).toBe(10_100);
  });
});

describe("startup resource inventory", () => {
  const sample = [
    { pathname: "/font.woff2", transferSize: 0, encodedBodySize: 48000, decodedBodySize: 48000 },
    {
      pathname: "/font.woff2",
      transferSize: 48300,
      encodedBodySize: 48000,
      decodedBodySize: 48000,
    },
    { pathname: "/main.js", transferSize: 10300, encodedBodySize: 10000, decodedBodySize: 40000 },
    { pathname: "/style.css", transferSize: 2300, encodedBodySize: 2000, decodedBodySize: 9000 },
    { pathname: "/hero.avif", transferSize: 90300, encodedBodySize: 90000, decodedBodySize: 90000 },
    { pathname: "/film.mp4", transferSize: 0, encodedBodySize: 0, decodedBodySize: 0 },
    { pathname: "/data", transferSize: 400, encodedBodySize: 100, decodedBodySize: 100 },
  ];

  it("retains cached bytes and repeated requests", () => {
    expect(summarizeStartupResources(sample).font).toEqual({
      count: 2,
      accountedBytes: 96300,
      transferBytes: 48300,
      encodedBytes: 96000,
      decodedBytes: 96000,
      unmeasuredCount: 0,
    });
  });

  it("keeps transfer, encoded and decoded measurements separate", () => {
    expect(summarizeStartupResources(sample).javascript).toEqual({
      count: 1,
      accountedBytes: 10300,
      transferBytes: 10300,
      encodedBytes: 10000,
      decodedBytes: 40000,
      unmeasuredCount: 0,
    });
  });

  it("classifies CSS and images", () => {
    const totals = summarizeStartupResources(sample);
    expect(totals.css.accountedBytes).toBe(2300);
    expect(totals.image.accountedBytes).toBe(90300);
  });

  it("marks zero-size entries as unmeasured", () => {
    expect(summarizeStartupResources(sample).media.unmeasuredCount).toBe(1);
  });

  it("retains other resource types", () => {
    expect(summarizeStartupResources(sample).other.accountedBytes).toBe(400);
  });

  it("returns an empty inventory for no requests", () => {
    expect(summarizeStartupResources([]).font).toEqual({
      count: 0,
      accountedBytes: 0,
      transferBytes: 0,
      encodedBytes: 0,
      decodedBytes: 0,
      unmeasuredCount: 0,
    });
  });
});
