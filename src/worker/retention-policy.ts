// Pure retention rules (PRIV-01). Proposed under the owner's "whatever is the standard"
// delegation (decisions.md, 11 Dec 2026); legal applicability is unverified. This module only
// answers "is this record past its period"; nothing here deletes, schedules or reads storage.
const DAY = 86_400_000;

export const RETENTION = {
  unsuccessful: 90 * DAY, // owner-decided 8 Dec
  heldResolved: 30 * DAY,
  deliveryFinished: 30 * DAY,
  bookedClient: 6 * 365 * DAY + 2 * DAY, // 6 years incl. leap days, from the event date
  auditLog: 365 * DAY,
} as const;

export type RetentionRecord =
  | { kind: "unsuccessful"; unsuccessfulAt: string | null }
  | { kind: "heldResolved"; resolvedAt: string | null }
  | { kind: "deliveryFinished"; deliveredOrFailedAt: string | null; deliveryUncertain?: boolean }
  | { kind: "bookedClient"; eventDate: string | null }
  | { kind: "auditLog"; createdAt: string | null };

/** True only when the period has fully passed. Unknown, malformed, future or uncertain input is never due (fail closed). */
export function isRetentionDue(record: RetentionRecord, now: Date): boolean {
  const start = startOf(record);
  if (start === null) return false;
  if (record.kind === "deliveryFinished" && record.deliveryUncertain) return false;
  const t = Date.parse(start);
  if (!Number.isFinite(t)) return false;
  return now.getTime() - t >= RETENTION[record.kind];
}

function startOf(r: RetentionRecord): string | null {
  switch (r.kind) {
    case "unsuccessful":
      return r.unsuccessfulAt;
    case "heldResolved":
      return r.resolvedAt;
    case "deliveryFinished":
      return r.deliveredOrFailedAt;
    case "bookedClient":
      return r.eventDate;
    case "auditLog":
      return r.createdAt;
  }
}
