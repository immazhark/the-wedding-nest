/** Also bound slow or stalled upload streams, not just their total byte length. */
export const BODY_READ_TIMEOUT_MS = 10_000;
export class BodyReadTimeout extends Error {}

/** Enforce a byte limit and either the caller's deadline or the default read timeout. */
export async function readBody(
  request: Request | Response,
  maxBytes: number,
  signal?: AbortSignal,
): Promise<string | null> {
  if (signal?.aborted) throw new BodyReadTimeout();
  if (!request.body) return "";
  const reader = request.body.getReader();

  // Keep the actual read separate from the deadline: a misbehaving transport
  // can ignore cancellation, but must never delay the caller's timeout response.
  const read = async (): Promise<string | null> => {
    // Copy each chunk immediately into a bounded buffer. Retaining views can
    // keep oversized backing stores alive or observe later producer mutations.
    const bytes = new Uint8Array(maxBytes);
    let size = 0;
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value.byteLength > maxBytes - size) {
          // Cancellation is best effort, including streams that ignore it.
          void reader.cancel().catch(() => {});
          return null;
        }
        bytes.set(value, size);
        size += value.byteLength;
      }
    } finally {
      reader.releaseLock();
    }
    return new TextDecoder().decode(bytes.subarray(0, size));
  };

  let timer: ReturnType<typeof setTimeout> | undefined;
  let stop: (() => void) | undefined;
  const deadline = new Promise<never>((_resolve, reject) => {
    stop = () => {
      // Settle the timeout first: a late successful read must not be accepted.
      reject(new BodyReadTimeout());
      void reader.cancel().catch(() => {});
    };
    if (signal) signal.addEventListener("abort", stop, { once: true });
    else timer = setTimeout(stop, BODY_READ_TIMEOUT_MS);
  });
  try {
    return await Promise.race([read(), deadline]);
  } finally {
    clearTimeout(timer);
    if (stop) signal?.removeEventListener("abort", stop);
  }
}
