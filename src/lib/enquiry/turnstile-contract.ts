/** Shared client/server Turnstile action and isolated official dummy-key contract. */
export const ENQUIRY_TURNSTILE_ACTION = "enquiry";
export const STAGING_ENQUIRY_ORIGIN = "https://the-wedding-nest-staging.mazharkhan-it.workers.dev";

// Public Cloudflare test credential, not a production secret.
const DUMMY_SUCCESS_SECRET = "1x0000000000000000000000000000000AA";

export function isDummyEnquirySecret(secret: string): boolean {
  return secret === DUMMY_SUCCESS_SECRET;
}

export function matchesEnquiryVerification(
  outcome: unknown,
  origin: string,
  requestOrigin: string,
  secret: string,
): boolean {
  if (typeof outcome !== "object" || outcome === null || Array.isArray(outcome)) return false;
  if (!("success" in outcome) || outcome.success !== true || !("hostname" in outcome)) return false;
  if (isDummyEnquirySecret(secret)) {
    return (
      origin === STAGING_ENQUIRY_ORIGIN &&
      requestOrigin === STAGING_ENQUIRY_ORIGIN &&
      outcome.hostname === "example.com" &&
      !("action" in outcome)
    );
  }
  return (
    outcome.hostname === new URL(origin).hostname &&
    "action" in outcome &&
    outcome.action === ENQUIRY_TURNSTILE_ACTION
  );
}
