import { describe, expect, it, vi } from "vitest";
import { createAccessKeyReader } from "../../src/worker/operator-keys";

const TEAM = "fixture.cloudflareaccess.com";
const KEY = { kty: "RSA", kid: "fixture", n: "abc", e: "AQAB" };
const success = () => Response.json({ keys: [KEY] });

describe("Access signing key retrieval", () => {
  it("does not cache an invalid response, and caches a validated key set", async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce(Response.json({ keys: [] }))
      .mockImplementation(async () => success());
    const read = createAccessKeyReader(fetcher);
    await expect(read(TEAM)).rejects.toThrow();
    expect(await read(TEAM)).toEqual([KEY]);
    expect(await read(TEAM)).toEqual([KEY]);
    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(fetcher.mock.calls[1]?.[0]).toBe(`https://${TEAM}/cdn-cgi/access/certs`);
    expect(fetcher.mock.calls[1]?.[1]).toMatchObject({ redirect: "manual" });
  });

  it("refreshes at the exact cache lifetime and when the clock predates the cached keys", async () => {
    vi.useFakeTimers();
    try {
      const start = 1_800_000_000_000;
      vi.setSystemTime(start);
      const rotated = { ...KEY, kid: "rotated" };
      const fetcher = vi
        .fn()
        .mockResolvedValueOnce(success())
        .mockImplementation(async () => Response.json({ keys: [rotated] }));
      const read = createAccessKeyReader(fetcher);
      expect(await read(TEAM)).toEqual([KEY]);
      vi.setSystemTime(start + 599_999);
      expect(await read(TEAM)).toEqual([KEY]);
      expect(fetcher).toHaveBeenCalledTimes(1);
      vi.setSystemTime(start + 600_000);
      expect(await read(TEAM)).toEqual([rotated]);
      vi.setSystemTime(start - 1);
      expect(await read(TEAM)).toEqual([rotated]);
      expect(fetcher).toHaveBeenCalledTimes(3);
    } finally {
      vi.useRealTimers();
    }
  });

  it.each([600_000, -1])(
    "does not resurrect invalidated keys after failed refresh (%s ms)",
    async (offset) => {
      vi.useFakeTimers();
      try {
        const start = 1_800_000_000_000;
        vi.setSystemTime(start);
        const rotated = { ...KEY, kid: "rotated" };
        const fetcher = vi
          .fn()
          .mockResolvedValueOnce(success())
          .mockRejectedValueOnce(new Error("fixture unavailable"))
          .mockRejectedValueOnce(new Error("fixture unavailable"))
          .mockImplementation(async () => Response.json({ keys: [rotated] }));
        const read = createAccessKeyReader(fetcher);
        expect(await read(TEAM)).toEqual([KEY]);
        vi.setSystemTime(start + offset);
        await expect(read(TEAM)).rejects.toThrow();
        vi.setSystemTime(start + 1);
        await expect(read(TEAM)).rejects.toThrow();
        expect(await read(TEAM)).toEqual([rotated]);
        expect(fetcher).toHaveBeenCalledTimes(4);
      } finally {
        vi.useRealTimers();
      }
    },
  );

  it("rejects redirected key responses without reading or caching their keys", async () => {
    const cancel = vi.fn();
    const redirected = new Response(
      new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(
            new TextEncoder().encode(JSON.stringify({ keys: [{ ...KEY, kid: "redirected" }] })),
          );
        },
        pull(controller) {
          controller.close();
        },
        cancel,
      }),
    );
    vi.spyOn(redirected, "redirected", "get").mockReturnValue(true);
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce(redirected)
      .mockImplementation(async () => success());
    const read = createAccessKeyReader(fetcher);
    await expect(read(TEAM)).rejects.toThrow("Access keys unavailable");
    expect(cancel).toHaveBeenCalledTimes(1);
    expect(await read(TEAM)).toEqual([KEY]);
    expect(await read(TEAM)).toEqual([KEY]);
    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(fetcher.mock.calls[0]?.[1]).toMatchObject({ redirect: "manual" });
  });

  it("does not accept an oversized key response or an unrelated host", async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response("x".repeat(65_537)));
    const read = createAccessKeyReader(fetcher);
    await expect(read("invalid.example")).rejects.toThrow();
    expect(fetcher).not.toHaveBeenCalled();
    await expect(read(TEAM)).rejects.toThrow();
  });

  it("fails closed at the deadline and never caches a late fetch result", async () => {
    vi.useFakeTimers();
    try {
      let complete!: (response: Response) => void;
      const fetcher = vi
        .fn()
        .mockImplementationOnce(() => new Promise<Response>((resolve) => (complete = resolve)))
        .mockImplementation(async () => success());
      const read = createAccessKeyReader(fetcher);
      const pending = read(TEAM);
      const rejected = expect(pending).rejects.toThrow("Access key deadline");
      await vi.advanceTimersByTimeAsync(10_000);
      await rejected;
      expect(fetcher.mock.calls[0]?.[1]?.signal.aborted).toBe(true);
      complete(success());
      await Promise.resolve();
      expect(await read(TEAM)).toEqual([KEY]);
      expect(fetcher).toHaveBeenCalledTimes(2);
    } finally {
      vi.useRealTimers();
    }
  });

  it("cancels a stalled body at the total deadline even after a slow fetch", async () => {
    vi.useFakeTimers();
    try {
      let complete!: (response: Response) => void;
      const cancel = vi.fn(() => new Promise<void>(() => {}));
      const fetcher = vi
        .fn()
        .mockImplementationOnce(() => new Promise<Response>((resolve) => (complete = resolve)))
        .mockImplementation(async () => success());
      const read = createAccessKeyReader(fetcher);
      const rejected = expect(read(TEAM)).rejects.toThrow("Access key deadline");
      await vi.advanceTimersByTimeAsync(7_000);
      complete(
        new Response(
          new ReadableStream<Uint8Array>({
            pull: () => new Promise<void>(() => {}),
            cancel,
          }),
        ),
      );
      await vi.advanceTimersByTimeAsync(0);
      await vi.advanceTimersByTimeAsync(3_000);
      await rejected;
      expect(cancel).toHaveBeenCalledTimes(1);
      expect(vi.getTimerCount()).toBe(0);
      expect(await read(TEAM)).toEqual([KEY]);
      expect(fetcher).toHaveBeenCalledTimes(2);
    } finally {
      vi.useRealTimers();
    }
  });

  it("bounds a stalled response body within the same deadline", async () => {
    vi.useFakeTimers();
    try {
      const fetcher = vi.fn().mockResolvedValue(new Response(new ReadableStream<Uint8Array>()));
      const pending = createAccessKeyReader(fetcher)(TEAM);
      const rejected = expect(pending).rejects.toThrow();
      await vi.advanceTimersByTimeAsync(10_000);
      await rejected;
      expect(fetcher.mock.calls[0]?.[1]?.signal.aborted).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });
});
