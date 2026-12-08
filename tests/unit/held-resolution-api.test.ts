import { describe, expect, it, vi } from "vitest";
import { routeOperator } from "../../src/worker/operator-route";
import type { D1Like } from "../../src/worker/types";

const ID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const CREATED = "2026-11-29T10:00:00.000Z";
const NOW = "2026-12-01T10:00:00.000Z";
const ACTOR = "resolver@example.invalid";
const PATH = `https://twn.test/api/operator/delivery-held/${ID}/resolution`;
const review = {
  createdAt: CREATED,
  attempts: 8,
  reason: "provider",
  disposition: "closed_without_replay",
};
const ASSETS = { fetch: async () => new Response("unexpected asset", { status: 500 }) };
const get = () => new Request(PATH);
const post = (body: unknown = review, headers: Record<string, string> = {}) =>
  new Request(PATH, {
    method: "POST",
    headers: { origin: "https://twn.test", "content-type": "application/json", ...headers },
    body: JSON.stringify(body),
  });

function fixture() {
  const logs: unknown[] = [];
  const first = vi.fn().mockResolvedValue(null);
  const run = vi.fn().mockResolvedValue({ meta: { changes: 1 } });
  const bind = vi.fn(() => ({ first, run }));
  const prepare = vi.fn(() => ({ bind }));
  const db = { prepare } as unknown as D1Like;
  const env = {
    ASSETS,
    DB: db,
    OPERATOR_HELD_RESOLUTION_ENABLED: "true",
    OPERATOR_HELD_RESOLVERS: ACTOR,
  };
  const deps = (actor: string | null = ACTOR) => ({
    authenticate: async () => actor,
    now: () => NOW,
    log: (entry: unknown) => logs.push(entry),
  });
  return { env, deps, logs, first, run, bind, prepare };
}

describe("default-off held resolution API", () => {
  it("fails closed before storage for anonymous, ordinary or disabled operators", async () => {
    const f = fixture();
    for (const request of [get(), post()]) {
      for (const [env, actor] of [
        [f.env, null],
        [f.env, "ordinary@example.invalid"],
        [{ ...f.env, OPERATOR_HELD_RESOLUTION_ENABLED: "false" }, ACTOR],
        [{ ...f.env, OPERATOR_HELD_RESOLUTION_ENABLED: "TRUE" }, ACTOR],
        [{ ...f.env, OPERATOR_HELD_RESOLVERS: "" }, ACTOR],
        [{ ASSETS, DB: undefined }, ACTOR],
      ] as const) {
        const response = await routeOperator(request, env, f.deps(actor));
        expect(response?.status).toBe(404);
        expect(response?.headers.get("cache-control")).toBe("no-store");
        expect(response?.headers.get("x-robots-tag")).toContain("noindex");
      }
    }
    expect(f.prepare).not.toHaveBeenCalled();
    expect(f.logs).toEqual([]);
  });

  it("returns only authoritative disposition metadata and does not log identities", async () => {
    const f = fixture();
    const absent = await routeOperator(get(), f.env, f.deps());
    expect(await absent?.json()).toEqual({ resolution: null });
    f.first.mockResolvedValueOnce({
      disposition: "closed_without_replay",
      resolved_at: NOW,
      operator: ACTOR,
      notice_json: "private fixture",
    });
    const present = await routeOperator(get(), f.env, f.deps());
    expect(present?.status).toBe(200);
    expect(await present?.json()).toEqual({
      resolution: { disposition: "closed_without_replay", resolvedAt: NOW },
    });
    expect(present?.headers.get("cache-control")).toBe("no-store");
    expect(f.run).not.toHaveBeenCalled();
    expect(f.logs).toEqual([]);
  });

  it("requires same-origin JSON and refuses extra actor, timestamp or event fields", async () => {
    const f = fixture();
    for (const [request, status] of [
      [post(review, { origin: "https://other.test" }), 403],
      [post(review, { "content-type": "text/plain" }), 415],
      [post({ ...review, actor: ACTOR }), 400],
      [post({ ...review, eventId: ID }), 400],
      [post({ ...review, resolvedAt: NOW }), 400],
      [post({ ...review, disposition: "replay" }), 400],
      [post({ ...review, attempts: -1 }), 400],
      [post({ ...review, reason: "unknown" }), 400],
      [post(review, { "content-length": "1025" }), 413],
      [post({ ...review, reason: "a".repeat(1100) }), 413],
      [new Request(PATH, { method: "DELETE" }), 405],
    ] as const) {
      expect((await routeOperator(request, f.env, f.deps()))?.status).toBe(status);
    }
    expect(f.prepare).not.toHaveBeenCalled();
  });

  it("fails safely when storage is unconfigured", async () => {
    const f = fixture();
    const response = await routeOperator(get(), { ...f.env, DB: undefined }, f.deps());
    expect(response?.status).toBe(503);
    expect(await response?.json()).toEqual({ error: "not_configured" });
    expect(f.prepare).not.toHaveBeenCalled();
  });

  it("bounds a stalled upload before attempting any database write", async () => {
    const f = fixture();
    vi.useFakeTimers();
    try {
      const body = new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(new TextEncoder().encode("{"));
        },
      });
      const init: RequestInit & { duplex: "half" } = {
        method: "POST",
        headers: { origin: "https://twn.test", "content-type": "application/json" },
        body,
        duplex: "half",
      };
      const pending = routeOperator(new Request(PATH, init), f.env, f.deps());
      await vi.advanceTimersByTimeAsync(10_001);
      const response = await pending;
      expect(response?.status).toBe(408);
      expect(await response?.json()).toEqual({ error: "request_timeout" });
      expect(f.prepare).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });

  it("binds only the authenticated actor, path reference and server clock", async () => {
    const f = fixture();
    const response = await routeOperator(post(), f.env, f.deps());
    expect(response?.status).toBe(200);
    expect(await response?.json()).toEqual({ ok: true });
    expect(f.bind).toHaveBeenCalledWith(
      ID,
      CREATED,
      8,
      "provider",
      "closed_without_replay",
      NOW,
      ACTOR,
      8,
    );
    expect(f.run).toHaveBeenCalledTimes(1);
    expect(f.logs).toEqual([{ event: "operator", action: "held_resolution", outcome: "recorded" }]);
  });

  it("distinguishes conflict from uncertain writes and never retries the latter", async () => {
    const f = fixture();
    f.run.mockResolvedValueOnce({ meta: { changes: 0 } });
    const conflict = await routeOperator(post(), f.env, f.deps());
    expect(conflict?.status).toBe(409);
    expect(await conflict?.json()).toEqual({ error: "stale_or_resolved" });
    f.run.mockRejectedValueOnce(new Error("private database error"));
    const uncertain = await routeOperator(post(), f.env, f.deps());
    expect(uncertain?.status).toBe(503);
    expect(await uncertain?.json()).toEqual({ error: "resolution_unconfirmed" });
    expect(f.run).toHaveBeenCalledTimes(2);
    expect(f.first).not.toHaveBeenCalled();
    expect(f.logs).toEqual([
      { event: "operator", action: "held_resolution", outcome: "conflict" },
      { event: "operator", action: "held_resolution", outcome: "unconfirmed" },
    ]);
  });

  it("reports read failures safely rather than returning an absent resolution", async () => {
    const f = fixture();
    f.first.mockRejectedValueOnce(new Error("private read failure"));
    const response = await routeOperator(get(), f.env, f.deps());
    expect(response?.status).toBe(503);
    expect(await response?.json()).toEqual({ error: "storage_unavailable" });
    expect(f.logs).toEqual([
      { event: "operator", action: "held_resolution_read", outcome: "unavailable" },
    ]);
  });
});

describe("held resolution capability", () => {
  it("advertises the feature only with explicit verified resolver authority", async () => {
    const f = fixture();
    const env = {
      ...f.env,
      DB: {
        prepare: () => ({
          bind: () => ({
            all: async () => ({ results: [] }),
          }),
        }),
      },
    };
    const request = new Request("https://twn.test/api/operator/delivery-held");
    const authorized = await routeOperator(request, env, f.deps());
    expect(await authorized?.json()).toEqual({
      events: [],
      nextCursor: null,
      resolutionEnabled: true,
    });
    const ordinary = await routeOperator(request, env, f.deps("ordinary@example.invalid"));
    expect(await ordinary?.json()).toEqual({ events: [], nextCursor: null });
    const disabled = await routeOperator(
      request,
      { ...env, OPERATOR_HELD_RESOLUTION_ENABLED: "false" },
      f.deps(),
    );
    expect(await disabled?.json()).toEqual({ events: [], nextCursor: null });
  });
});
