/** Dormant administrative review only: no Worker route, scheduler, provider or live caller. */
import { isCanonicalInstant } from "./notification-window";
import { OUTBOX_MAX_ATTEMPTS } from "./outbox";
import type { D1Like } from "./types";

const EVENT_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const REASONS = ["invalid_event", "provider", "attempts_exhausted"] as const;
const DISPOSITIONS = ["closed_without_replay", "handled_manually"] as const;
type Disposition = (typeof DISPOSITIONS)[number];

export class InvalidHeldResolution extends Error {}

function isDisposition(value: unknown): value is Disposition {
  return typeof value === "string" && (DISPOSITIONS as readonly string[]).includes(value);
}

function validId(value: unknown): value is string {
  return typeof value === "string" && EVENT_ID.test(value);
}

export interface HeldResolution {
  disposition: Disposition;
  resolvedAt: string;
}

/** Restricted read-back for an uncertain acknowledgement. No payload, actor or provider data. */
export async function readHeldResolution(
  db: D1Like,
  eventId: unknown,
): Promise<HeldResolution | null> {
  if (!validId(eventId)) throw new InvalidHeldResolution("Invalid event reference");
  const row = await db
    .prepare(
      "SELECT disposition, resolved_at FROM notification_hold_resolution WHERE event_id = ?1",
    )
    .bind(eventId)
    .first<{ disposition: unknown; resolved_at: unknown }>();
  if (!row) return null;
  if (!isDisposition(row.disposition) || !isCanonicalInstant(row.resolved_at)) {
    throw new Error("Invalid held resolution data");
  }
  return { disposition: row.disposition, resolvedAt: row.resolved_at };
}

/**
 * One immutable administrative disposition, never an email acknowledgement or a replay.
 * The future caller must authenticate and authorize the operator, using the verified actor
 * and a server clock rather than accepting either from the request. Activation and policy
 * are separately gated. The existing pending-delivery retention exclusion is unchanged.
 *
 * A conditional INSERT records the current reviewed state and actor atomically without
 * modifying the outbox. For an unknown acknowledgement, read back; do not retry the write.
 */
export async function recordHeldResolution(
  db: D1Like,
  request: unknown,
  operator: string,
  now: string,
): Promise<{ status: "recorded" | "conflict" | "unconfirmed" }> {
  if (!request || typeof request !== "object" || Array.isArray(request)) {
    throw new InvalidHeldResolution("Invalid review");
  }
  const { eventId, createdAt, attempts, reason, disposition } = request as Record<string, unknown>;
  if (
    Object.keys(request).length !== 5 ||
    !validId(eventId) ||
    !isCanonicalInstant(now) ||
    !isCanonicalInstant(createdAt) ||
    createdAt > now ||
    typeof attempts !== "number" ||
    !Number.isSafeInteger(attempts) ||
    attempts < 0 ||
    typeof reason !== "string" ||
    !(REASONS as readonly string[]).includes(reason) ||
    !isDisposition(disposition) ||
    typeof operator !== "string" ||
    operator.length > 254 ||
    !/^[!-?A-~]+@[a-z0-9.-]+$/.test(operator) ||
    operator !== operator.toLowerCase()
  ) {
    throw new InvalidHeldResolution("Invalid review");
  }
  try {
    const result = await db
      .prepare(
        "INSERT INTO notification_hold_resolution " +
          "(event_id, event_created_at, reviewed_attempts, reviewed_reason, disposition, resolved_at, operator) " +
          "SELECT id, created_at, attempts, ?4, ?5, ?6, ?7 FROM outbox " +
          "WHERE id = ?1 AND created_at = ?2 AND attempts = ?3 AND kind = 'enquiry.created' " +
          "AND delivered_at IS NULL AND accepted_provider_id IS NULL " +
          "AND (held_reason = ?4 OR (held_reason IS NULL AND ?4 = 'attempts_exhausted' AND attempts >= ?8)) " +
          "AND (lease_until IS NULL OR (length(lease_until) = 24 " +
          "AND strftime('%Y-%m-%dT%H:%M:%fZ', lease_until, '+0 seconds') = lease_until " +
          "AND lease_until <= ?6)) ON CONFLICT(event_id) DO NOTHING",
      )
      .bind(eventId, createdAt, attempts, reason, disposition, now, operator, OUTBOX_MAX_ATTEMPTS)
      .run();
    if (result.meta.changes === 1) return { status: "recorded" };
    if (result.meta.changes === 0) return { status: "conflict" };
    return { status: "unconfirmed" };
  } catch {
    return { status: "unconfirmed" };
  }
}
