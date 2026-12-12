// Pure retention rules (PRIV-01). Proposed under the owner's "whatever is the standard"
// delegation (decisions.md, 11 Dec 2026); legal applicability is unverified. This module only
// answers "is this record past its period"; nothing here deletes, schedules or reads storage.
//
// Supported timestamps (UTC only): `YYYY-MM-DDTHH:MM:SS(.sss)Z`, or a bare `YYYY-MM-DD`
// (an event date, read as 00:00:00.000 UTC). Anything else, or a date that does not exist,
// is malformed and never due. Day periods are exact multiples of 24 h. Year periods are
// calendar anniversaries in UTC; a 29 February start with no such day in the target year
// rolls to 1 March, so the record is kept one day longer, never shorter.
const DAY = 86_400_000;

export const RETENTION = {
  unsuccessful: { days: 90 }, // owner-decided 8 Dec
  heldResolved: { days: 30 },
  deliveryFinished: { days: 30 },
  bookedClient: { years: 6 }, // from the event date
  auditLog: { years: 1 }, // 12 calendar months
} as const;

export type RetentionRecord =
  | { kind: "unsuccessful"; unsuccessfulAt: string | null }
  | { kind: "heldResolved"; resolvedAt: string | null }
  // `deliveryUncertain` must be stated; only an explicit `false` can make a record due.
  | { kind: "deliveryFinished"; deliveredOrFailedAt: string | null; deliveryUncertain: boolean }
  | { kind: "bookedClient"; eventDate: string | null }
  | { kind: "auditLog"; createdAt: string | null };

const TIMESTAMP = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,3}))?Z)?$/;

/** Strict UTC parse; rejects anything Date would silently normalise (Feb 30, hour 24). */
function parseUtc(value: unknown): number | null {
  if (typeof value !== "string") return null;
  const m = TIMESTAMP.exec(value);
  if (!m) return null;
  const [y, mo, d, h = 0, mi = 0, s = 0] = m
    .slice(1, 7)
    .map((n) => (n === undefined ? 0 : Number(n)));
  const ms = m[7] ? Number(m[7].padEnd(3, "0")) : 0;
  const t = Date.UTC(y!, mo! - 1, d!, h, mi, s, ms);
  const back = new Date(t);
  const same =
    back.getUTCFullYear() === y &&
    back.getUTCMonth() === mo! - 1 &&
    back.getUTCDate() === d &&
    back.getUTCHours() === h &&
    back.getUTCMinutes() === mi &&
    back.getUTCSeconds() === s;
  return same ? t : null;
}

function expiry(start: number, period: { days: number } | { years: number }): number {
  if ("days" in period) return start + period.days * DAY;
  const at = new Date(start);
  // Date.UTC rolls 29 Feb of a non-leap year to 1 March, which is the intended behaviour.
  return Date.UTC(
    at.getUTCFullYear() + period.years,
    at.getUTCMonth(),
    at.getUTCDate(),
    at.getUTCHours(),
    at.getUTCMinutes(),
    at.getUTCSeconds(),
    at.getUTCMilliseconds(),
  );
}

/** True only when the period has fully passed. Unknown, malformed, future or uncertain input is never due (fail closed). */
export function isRetentionDue(record: RetentionRecord, now: Date): boolean {
  if (!(now instanceof Date) || !Number.isFinite(now.getTime())) return false;
  const period = (RETENTION as Record<string, { days: number } | { years: number }>)[record.kind];
  if (!period) return false;
  if (record.kind === "deliveryFinished" && record.deliveryUncertain !== false) return false;
  const start = parseUtc(startOf(record));
  if (start === null || start > now.getTime()) return false;
  return now.getTime() >= expiry(start, period);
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
