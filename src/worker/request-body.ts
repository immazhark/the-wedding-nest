/** Also bound slow or stalled upload streams, not just their total byte length. */
export const BODY_READ_TIMEOUT_MS = 10_000;
export class BodyReadTimeout extends Error {}

/** Enforce a total time and byte limit while consuming untrusted body streams. */
export async function readBody(
  request: Request | Response,
  maxBytes: number,
): Promise<string | null> {
  if (!request.body) return "";
  const reader = request.body.getReader();

  // Keep the actual read separate from the deadline: a misbehaving transport
  // can ignore cancellation, but must never delay the handler's 408 response.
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
  const deadline = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => {
      // Settle the timeout first: a late successful read must not be accepted.
      reject(new BodyReadTimeout());
      void reader.cancel().catch(() => {});
    }, BODY_READ_TIMEOUT_MS);
  });
  try {
    return await Promise.race([read(), deadline]);
  } finally {
    clearTimeout(timer);
  }
}
