/** Official Cloudflare dummy site keys; none may represent a live intake. */
const DUMMY_TURNSTILE_SITE_KEYS = new Set([
  "1x00000000000000000000AA",
  "2x00000000000000000000AB",
  "1x00000000000000000000BB",
  "2x00000000000000000000BB",
  "3x00000000000000000000FF",
]);

/** Presentation only: never enables indexing, enquiry intake or a deployment. */
export function previewNoticeMode(flags: {
  publicRelease?: string | undefined;
  enquiriesEnabled?: string | undefined;
  turnstileSiteKey?: string | undefined;
}): "test" | "design" | null {
  // A public-release flag must never conceal the fictional-data warning.
  if (
    flags.enquiriesEnabled === "true" &&
    DUMMY_TURNSTILE_SITE_KEYS.has(flags.turnstileSiteKey ?? "")
  ) {
    return "test";
  }
  return flags.publicRelease === "true" ? null : "design";
}

/**
 * Which planner a build renders. "contact-only" is the approved public website with
 * live intake off: four planning steps, no contact fields, visitor-initiated hand-off.
 */
export function plannerMode(flags: {
  publicRelease?: string | undefined;
  enquiriesEnabled?: string | undefined;
  turnstileSiteKey?: string | undefined;
}): "submit" | "contact-only" | "preview" {
  if (flags.enquiriesEnabled === "true") return "submit";
  return previewNoticeMode(flags) === null ? "contact-only" : "preview";
}

/** Build-time fail-closed guard. Actual domain/route state still requires release verification. */
export function assertIndexableRelease(
  flags: {
    indexable: boolean;
    publicRelease?: string | undefined;
    enquiriesEnabled?: string | undefined;
    turnstileSiteKey?: string | undefined;
  },
  deployment: { workers_dev?: unknown; preview_urls?: unknown },
): void {
  if (!flags.indexable) return;
  if (previewNoticeMode(flags) === "test") {
    throw new Error("A test environment must never publish an indexable build.");
  }
  if (flags.publicRelease !== "true") {
    throw new Error("Indexing requires separate public release approval (PUBLIC_SITE_RELEASED).");
  }
  if (deployment.workers_dev !== false || deployment.preview_urls !== false) {
    throw new Error(
      "Indexable assets must not be served on preview hosts: explicitly disable workers_dev and preview_urls before the approved production release.",
    );
  }
}
