import { describe, expect, it, vi } from "vitest";
import { readBody } from "../../src/worker/request-body";

const encode = (text: string) => new TextEncoder().encode(text);
const body = (chunks: Uint8Array[]) =>
  new Response(
    new ReadableStream<Uint8Array>({
      start(controller) {
        for (const chunk of chunks) controller.enqueue(chunk);
        controller.close();
      },
    }),
  );

describe("bounded body buffering", () => {
  it("preserves earlier bytes when the producer reuses a mutable buffer", async () => {
    let offset = 0;
    const byte = new Uint8Array(1);
    const stream = new ReadableStream<Uint8Array>(
      {
        pull(controller) {
          if (offset === 3) {
            controller.close();
            return;
          }
          byte[0] = 65 + offset++;
          controller.enqueue(byte);
        },
      },
      { highWaterMark: 0 },
    );
    expect(await readBody(new Response(stream), 3)).toBe("ABC");
  });

  it("preserves multibyte characters split across chunks and exact byte limits", async () => {
    const bytes = encode("aé💍");
    const chunks = Array.from(bytes, (byte) => Uint8Array.of(byte));
    expect(await readBody(body(chunks), bytes.length)).toBe("aé💍");
    expect(await readBody(body(chunks), bytes.length - 1)).toBeNull();
  });

  it("preserves empty bodies and existing invalid UTF-8 replacement behavior", async () => {
    expect(await readBody(new Response(null), 1)).toBe("");
    expect(await readBody(body([new Uint8Array(0), encode("a")]), 1)).toBe("a");
    expect(await readBody(body([Uint8Array.of(0xff)]), 1)).toBe("�");
  });

  it("accepts a maximally fragmented body within the configured limit", async () => {
    const limit = 16 * 1024;
    const chunks = Array.from({ length: limit }, () => Uint8Array.of(97));
    expect(await readBody(body(chunks), limit)).toBe("a".repeat(limit));
  });

  it("rejects overflow without waiting for EOF or cancellation completion", async () => {
    const cancel = vi.fn(() => new Promise<void>(() => {}));
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(encode("abcd"));
        controller.enqueue(encode("e"));
      },
      cancel,
    });
    expect(await readBody(new Response(stream), 4)).toBeNull();
    expect(cancel).toHaveBeenCalledTimes(1);
  });
});
