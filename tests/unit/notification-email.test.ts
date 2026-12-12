import { describe, expect, it, vi } from "vitest";
import { sendOperatorEmail } from "../../src/worker/notification-email";

const event = {
  id: "12345678-1234-1234-1234-123456789abc",
  createdAt: "2026-11-24T00:00:00.000Z",
  notice: {
    enquiryId: "abcdefab-1234-1234-1234-123456789abc",
    subject: "The Wedding Nest | New enquiry ABCDEFAB",
    text: "Fictional private enquiry",
  },
};
const config = { enabled: "true", apiKey: "re_fictional_test_only", domainVerified: true };
const now = new Date("2026-11-24T01:00:00.000Z");
const accepted = () => new Response(JSON.stringify({ id: "aaaaaaaa-1234-1234-1234-123456789abc" }));

describe("dormant operator email adapter", () => {
  it("fails closed before network access for disabled or incomplete configuration", async () => {
    const fetcher = vi.fn();
    for (const invalid of [
      { ...config, enabled: undefined },
      { ...config, enabled: "TRUE" },
      { ...config, apiKey: "" },
      { ...config, domainVerified: false },
    ]) {
      expect(await sendOperatorEmail(invalid, event, now, fetcher)).toEqual({
        status: "blocked",
        reason: "configuration",
      });
    }
    expect(fetcher).not.toHaveBeenCalled();
  });
  it("sends only to the approved operator with fixed headers and stable event key", async () => {
    const fetcher = vi.fn().mockImplementation(async () => accepted());
    expect((await sendOperatorEmail(config, event, now, fetcher)).status).toBe("accepted");
    await sendOperatorEmail(config, event, now, fetcher);
    const [url, options] = fetcher.mock.calls[0]!;
    expect(url).toBe("https://api.resend.com/emails");
    expect(options.redirect).toBe("manual");
    expect(options.headers["Idempotency-Key"]).toBe(`twn-enquiry/${event.id}`);
    expect(fetcher.mock.calls[1]![1].body).toBe(options.body);
    expect(JSON.parse(options.body)).toEqual({
      from: "The Wedding Nest <enquiries@theweddingnest.in>",
      to: ["theweddingnest.events@gmail.com"],
      reply_to: "theweddingnest.events@gmail.com",
      subject: event.notice.subject,
      text: event.notice.text,
    });
  });
  it("refuses stale, future or malformed events without calling the provider", async () => {
    const fetcher = vi.fn();
    for (const changed of [
      { ...event, id: "invalid" },
      { ...event, createdAt: "bad" },
      { ...event, createdAt: "2026-11-25T00:00:00.000Z" },
      { ...event, notice: { ...event.notice, subject: "Injected\r\nBcc: x" } },
    ]) {
      expect((await sendOperatorEmail(config, changed, now, fetcher)).status).toBe("blocked");
    }
    expect(
      await sendOperatorEmail(config, event, new Date("2026-11-24T23:00:00.000Z"), fetcher),
    ).toEqual({ status: "blocked", reason: "event" });
    expect(fetcher).not.toHaveBeenCalled();
  });
  it.each([429, 500, 503])(
    "returns retry for transient HTTP %i without echoing provider content",
    async (status) => {
      expect(
        await sendOperatorEmail(
          config,
          event,
          now,
          vi.fn().mockResolvedValue(new Response("private provider details", { status })),
        ),
      ).toEqual({ status: "retry", reason: "provider" });
    },
  );
  it.each([400, 401, 403, 409, 422])(
    "holds HTTP %i for review rather than blindly retrying",
    async (status) => {
      expect(
        await sendOperatorEmail(
          config,
          event,
          now,
          vi.fn().mockResolvedValue(new Response("private details", { status })),
        ),
      ).toEqual({ status: "blocked", reason: "provider" });
    },
  );
  it("treats a manual-mode 3xx as a retryable response problem", async () => {
    const fetcher = vi.fn().mockResolvedValueOnce(new Response(null, { status: 302 }));
    expect(await sendOperatorEmail(config, event, now, fetcher)).toEqual({
      status: "retry",
      reason: "response",
    });
  });
  it("does not acknowledge redirected success and preserves the retry key", async () => {
    const cancel = vi.fn();
    const response = new Response(
      new ReadableStream<Uint8Array>(
        {
          pull(controller) {
            controller.enqueue(
              new TextEncoder().encode(
                JSON.stringify({ id: "aaaaaaaa-1234-1234-1234-123456789abc" }),
              ),
            );
            controller.close();
          },
          cancel,
        },
        { highWaterMark: 0 },
      ),
    );
    vi.spyOn(response, "redirected", "get").mockReturnValue(true);
    const reader = vi.spyOn(response.body!, "getReader");
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce(response)
      .mockImplementation(async () => accepted());
    expect(await sendOperatorEmail(config, event, now, fetcher)).toEqual({
      status: "retry",
      reason: "response",
    });
    expect(reader).not.toHaveBeenCalled();
    expect(cancel).toHaveBeenCalledTimes(1);
    expect((await sendOperatorEmail(config, event, now, fetcher)).status).toBe("accepted");
    expect(fetcher).toHaveBeenCalledTimes(2);
    const first = fetcher.mock.calls[0]![1];
    const second = fetcher.mock.calls[1]![1];
    expect(first.headers["Idempotency-Key"]).toBe(second.headers["Idempotency-Key"]);
    expect(first.body).toBe(second.body);
    expect(first.redirect).toBe("manual");
  });

  it("returns retry on network failure without exposing exception content", async () => {
    expect(
      await sendOperatorEmail(config, event, now, vi.fn().mockRejectedValue(new Error("secret"))),
    ).toEqual({ status: "retry", reason: "network" });
  });
  it("aborts a stalled request after ten seconds", async () => {
    vi.useFakeTimers();
    try {
      const fetcher = vi.fn(
        (_input: unknown, init?: RequestInit) =>
          new Promise<Response>((_resolve, reject) => {
            init?.signal?.addEventListener("abort", () => reject(new Error("private timeout")), {
              once: true,
            });
          }),
      );
      const attempt = sendOperatorEmail(config, event, now, fetcher);
      await vi.advanceTimersByTimeAsync(10_000);
      expect(await attempt).toEqual({ status: "retry", reason: "network" });
      expect(fetcher.mock.calls[0]?.[1]?.signal?.aborted).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });
  it("settles the deadline even if the fetch transport ignores cancellation", async () => {
    vi.useFakeTimers();
    try {
      let complete!: (response: Response) => void;
      const fetcher = vi.fn(() => new Promise<Response>((resolve) => (complete = resolve)));
      const attempt = sendOperatorEmail(config, event, now, fetcher);
      await vi.advanceTimersByTimeAsync(10_000);
      expect(await attempt).toEqual({ status: "retry", reason: "network" });
      const response = accepted();
      const reader = vi.spyOn(response.body!, "getReader");
      complete(response);
      await Promise.resolve();
      expect(reader).not.toHaveBeenCalled();
      expect(fetcher).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it("cancels a stalled email body at the total deadline after a slow fetch", async () => {
    vi.useFakeTimers();
    try {
      let complete!: (response: Response) => void;
      const cancel = vi.fn(() => new Promise<void>(() => {}));
      const fetcher = vi.fn(() => new Promise<Response>((resolve) => (complete = resolve)));
      const attempt = sendOperatorEmail(config, event, now, fetcher);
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
      expect(await attempt).toEqual({ status: "retry", reason: "network" });
      expect(cancel).toHaveBeenCalledTimes(1);
      expect(vi.getTimerCount()).toBe(0);
      expect(fetcher).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it("includes response parsing in the same total deadline", async () => {
    vi.useFakeTimers();
    try {
      const response = new Response(new ReadableStream<Uint8Array>());
      const fetcher = vi.fn().mockResolvedValue(response);
      const attempt = sendOperatorEmail(config, event, now, fetcher);
      await vi.advanceTimersByTimeAsync(10_000);
      expect(await attempt).toEqual({ status: "retry", reason: "network" });
      expect(fetcher).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it("accepts a valid response at the exact byte limit", async () => {
    const id = "aaaaaaaa-1234-1234-1234-123456789abc";
    const json = JSON.stringify({ id });
    const body = json.padEnd(16 * 1024, " ");
    const fetcher = vi.fn().mockResolvedValue(new Response(body));
    expect(await sendOperatorEmail(config, event, now, fetcher)).toEqual({
      status: "accepted",
      providerId: id,
    });
  });

  it("rejects oversized success bodies by bytes, not characters", async () => {
    const id = "aaaaaaaa-1234-1234-1234-123456789abc";
    for (const body of [
      JSON.stringify({ id }).padEnd(16 * 1024 + 1, " "),
      JSON.stringify({ id, padding: "é".repeat(8 * 1024) }),
    ]) {
      const fetcher = vi.fn().mockResolvedValue(new Response(body));
      expect(await sendOperatorEmail(config, event, now, fetcher)).toEqual({
        status: "retry",
        reason: "response",
      });
      expect(fetcher).toHaveBeenCalledTimes(1);
    }
  });

  it("cancels an oversized streamed success before waiting for EOF", async () => {
    const cancel = vi.fn();
    const encoder = new TextEncoder();
    const response = new Response(
      new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(encoder.encode(" ".repeat(16 * 1024)));
          controller.enqueue(encoder.encode(" "));
        },
        cancel,
      }),
    );
    const fetcher = vi.fn().mockResolvedValue(response);
    expect(await sendOperatorEmail(config, event, now, fetcher)).toEqual({
      status: "retry",
      reason: "response",
    });
    expect(cancel).toHaveBeenCalledTimes(1);
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it("does not acknowledge malformed success responses", async () => {
    for (const body of ["not json", "{}", '{"id":"invalid"}']) {
      expect(
        await sendOperatorEmail(config, event, now, vi.fn().mockResolvedValue(new Response(body))),
      ).toEqual({ status: "retry", reason: "response" });
    }
  });
});
