/** Count cached payloads too; transferSize is zero for many browser-cache hits. */
export function accountedResourceBytes(resource: {
  transferSize: number;
  encodedBodySize: number;
}): number {
  return Math.max(resource.transferSize, resource.encodedBodySize);
}

/** Resource Timing sizes are distinct: encoded does not necessarily mean gzip. */
export type StartupResource = {
  pathname: string;
  transferSize: number;
  encodedBodySize: number;
  decodedBodySize: number;
};

type ResourceKind = "javascript" | "css" | "font" | "image" | "media" | "other";
type ResourceTotals = {
  count: number;
  accountedBytes: number;
  transferBytes: number;
  encodedBytes: number;
  decodedBytes: number;
  unmeasuredCount: number;
};

function emptyTotals(): ResourceTotals {
  return {
    count: 0,
    accountedBytes: 0,
    transferBytes: 0,
    encodedBytes: 0,
    decodedBytes: 0,
    unmeasuredCount: 0,
  };
}

function resourceKind(path: string): ResourceKind {
  if (/\.(?:m?js|cjs)$/i.test(path)) return "javascript";
  if (/\.css$/i.test(path)) return "css";
  if (/\.(?:woff2?|ttf|otf)$/i.test(path)) return "font";
  if (/\.(?:avif|webp|jpe?g|png|svg|gif|ico)$/i.test(path)) return "image";
  if (/\.(?:mp4|webm|mp3|ogg|wav|m4a)$/i.test(path)) return "media";
  return "other";
}

/** Preserve request counts and cached payloads; zero-size entries are not proof of zero cost. */
export function summarizeStartupResources(
  resources: readonly StartupResource[],
): Record<ResourceKind, ResourceTotals> {
  const totals = {
    javascript: emptyTotals(),
    css: emptyTotals(),
    font: emptyTotals(),
    image: emptyTotals(),
    media: emptyTotals(),
    other: emptyTotals(),
  };
  for (const resource of resources) {
    const bucket = totals[resourceKind(resource.pathname)];
    bucket.count++;
    bucket.accountedBytes += accountedResourceBytes(resource);
    bucket.transferBytes += resource.transferSize;
    bucket.encodedBytes += resource.encodedBodySize;
    bucket.decodedBytes += resource.decodedBodySize;
    if (resource.transferSize === 0 && resource.encodedBodySize === 0) {
      bucket.unmeasuredCount++;
    }
  }
  return totals;
}
