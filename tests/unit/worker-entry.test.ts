import { afterEach, describe, expect, it, vi } from "vitest";
import { STAGING_ENQUIRY_ORIGIN } from "../../src/lib/enquiry/turnstile-contract";
import worker from "../../src/worker/index";
import * as operatorAuth from "../../src/worker/operator-auth";

const PRODUCTION = "https://theweddingnest.in";
const PREVIEW = "https://preview.theweddingnest.in";

describe("worker entry", () => {
  afterEach(() => vi.restoreAllMocks());

  it.each([
    [PRODUCTION, "none", "true", "POST", 503, "not_configured"],
    [PRODUCTION, "invalid", "true", "POST", 503, "not_configured"],
    [PREVIEW, "valid", "true", "POST", 503, "not_configured"],
    [`${STAGING_ENQUIRY_ORIGIN}.example.test`, "none", "true", "POST", 503, "not_configured"],
    [PRODUCTION, "valid", "true", "POST", 415, "unsupported_media_type"],
    [STAGING_ENQUIRY_ORIGIN, "none", "true", "POST", 415, "unsupported_media_type"],
    [PREVIEW, "none", "false", "POST", 503, "enquiries_disabled"],
    [PRODUCTION, "none", "true", "GET", 405, "method_not_allowed"],
  ] as const)(
    "enforces intake isolation for %s with %s limiter, enabled=%s, %s",
    async (origin, limiter, enabled, method, status, error) => {
      vi.spyOn(console, "log").mockImplementation(() => {});
      const fetcher = vi
        .spyOn(globalThis, "fetch")
        .mockRejectedValue(new Error("Unexpected fetch"));
      const prepare = vi.fn(() => {
        throw new Error("Unexpected database access");
      });
      const batch = vi.fn(async () => {
        throw new Error("Unexpected database access");
      });
      const limit = vi.fn(async () => ({ success: true }));
      const env = {
        ENQUIRIES_ENABLED: enabled,
        DB: { prepare, batch },
        TURNSTILE_SECRET: "unit-test-secret",
        ALLOWED_ORIGINS: origin,
        ENQUIRY_RATE_LIMITER:
          limiter === "valid" ? { limit } : limiter === "invalid" ? ({} as never) : undefined,
        ASSETS: { fetch: async () => new Response("asset") },
      };
      const response = await worker.fetch(
        new Request(`${origin}/api/enquiry`, {
          method,
          headers: { origin, "content-type": "text/plain" },
          ...(method === "GET" ? {} : { body: "not-json" }),
        }),
        env,
      );
      expect(response.status).toBe(status);
      expect(await response.json()).toEqual({ error });
      expect(response.headers.get("cache-control")).toBe("no-store");
      expect(response.headers.get("x-content-type-options")).toBe("nosniff");
      expect(response.headers.get("x-robots-tag")).toBe("noindex, nofollow, noarchive");
      expect(fetcher).not.toHaveBeenCalled();
      expect(prepare).not.toHaveBeenCalled();
      expect(batch).not.toHaveBeenCalled();
      expect(limit).not.toHaveBeenCalled();
    },
  );

  it.each([
    ["/api/enquiry", 405, "method_not_allowed"],
    ["/api/operator/enquiries", 404, "not_found"],
    ["/api/unmapped", 404, "not_found"],
  ] as const)("protects dynamic response headers on %s", async (path, status, error) => {
    vi.spyOn(console, "log").mockImplementation(() => {});
    const env = { ASSETS: { fetch: async () => new Response("asset") } };
    const response = await worker.fetch(new Request(`${PRODUCTION}${path}`), env);
    expect(response.status).toBe(status);
    expect(await response.json()).toEqual({ error });
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(response.headers.get("x-content-type-options")).toBe("nosniff");
    expect(response.headers.get("x-robots-tag")).toBe("noindex, nofollow, noarchive");
    if (status === 405) expect(response.headers.get("allow")).toBe("POST");
  });

  it("preserves authenticated operator CSP and protects API and unexpected errors", async () => {
    vi.spyOn(operatorAuth, "authenticateOperator").mockResolvedValue("fixture@example.invalid");
    const env = {
      ASSETS: {
        fetch: async (request: Request) => {
          if (new URL(request.url).pathname === "/operator/throw") throw new Error("fixture");
          return new Response("fictional operator UI");
        },
      },
      DB: {
        prepare: () => ({
          bind: () => ({ all: async () => ({ results: [] }) }),
        }),
      },
    } as never;
    for (const [path, status] of [
      ["/api/operator/enquiries", 200],
      ["/operator/", 200],
      ["/operator/throw", 500],
    ] as const) {
      const response = await worker.fetch(new Request(`${PRODUCTION}${path}`), env);
      expect(response.status).toBe(status);
      expect(response.headers.get("cache-control")).toBe("no-store");
      expect(response.headers.get("x-content-type-options")).toBe("nosniff");
      expect(response.headers.get("x-robots-tag")).toBe("noindex, nofollow, noarchive");
      if (path === "/operator/") {
        expect(response.headers.get("content-security-policy")).toContain("default-src 'none'");
        expect(await response.text()).toBe("fictional operator UI");
      } else if (status === 500) {
        expect(await response.json()).toEqual({ error: "internal_error" });
      } else {
        expect(await response.json()).toEqual({ enquiries: [], nextCursor: null });
      }
    }
  });

  it("leaves public static caching and response identity unchanged", async () => {
    const asset = new Response("public fixture", {
      headers: { "cache-control": "public, max-age=60" },
    });
    const response = await worker.fetch(new Request(PRODUCTION), {
      ASSETS: { fetch: async () => asset },
    });
    expect(response).toBe(asset);
    expect(response.headers.get("cache-control")).toBe("public, max-age=60");
    expect(response.headers.has("x-robots-tag")).toBe(false);
  });

  it("answers an unexpected failure with a generic JSON 500 and a non-personal log", async () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    // A malformed binding makes the handler throw outside its own error handling.
    const env = {
      ENQUIRIES_ENABLED: "true",
      DB: {},
      TURNSTILE_SECRET: "s",
      ALLOWED_ORIGINS: 42,
      ASSETS: { fetch: async () => new Response("asset") },
    } as never;
    const res = await worker.fetch(
      new Request(`${STAGING_ENQUIRY_ORIGIN}/api/enquiry`, {
        method: "POST",
        headers: { origin: STAGING_ENQUIRY_ORIGIN, "content-type": "application/json" },
        body: JSON.stringify({ enquiry: { name: "Private Person", phone: "9999999999" } }),
      }),
      env,
    );
    expect(res.status).toBe(500);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
    expect(res.headers.get("x-robots-tag")).toBe("noindex, nofollow, noarchive");
    expect(await res.json()).toEqual({ error: "internal_error" });
    const logged = log.mock.calls.map((c) => String(c[0])).join("\n");
    expect(logged).toContain("internal_error");
    expect(logged).not.toMatch(/Private Person|9999999999/);
  });
});
