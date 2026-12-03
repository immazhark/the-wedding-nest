const STORAGE_TIMEOUT_MS = 5_000;

/** Bound a single binding acknowledgement, not the provider operation itself.
 * A timed-out write may already have committed. Never retry it automatically.
 */
export async function withStorageDeadline<T>(operation: Promise<T>): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const deadline = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => reject(new Error("storage_timeout")), STORAGE_TIMEOUT_MS);
  });
  try {
    return await Promise.race([operation, deadline]);
  } finally {
    clearTimeout(timer);
  }
}
