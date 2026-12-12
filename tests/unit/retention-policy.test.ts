import { describe, expect, it } from "vitest";
import { isRetentionDue, type RetentionRecord } from "../../src/worker/retention-policy";

// Supported timestamps: UTC only. `YYYY-MM-DDTHH:MM:SS(.sss)Z`, or a bare `YYYY-MM-DD`
// (an event date, read as 00:00:00.000 UTC). Day periods are exact multiples of 24 h;
// year periods are calendar anniversaries in UTC. A 29 February anniversary that does not
// exist rolls forward to 1 March (the record is kept one day longer, never shorter).
const d = (s: string) => new Date(s);
const audit = (createdAt: string | null): RetentionRecord => ({ kind: "auditLog", createdAt });
const booked = (eventDate: string | null): RetentionRecord => ({ kind: "bookedClient", eventDate });
const unsuccessful = (at: string | null): RetentionRecord => ({
  kind: "unsuccessful",
  unsuccessfulAt: at,
});
const finished = (at: string | null, uncertain: boolean | undefined): RetentionRecord =>
  ({
    kind: "deliveryFinished",
    deliveredOrFailedAt: at,
    deliveryUncertain: uncertain,
  }) as RetentionRecord;

describe("day-based periods (exact boundary)", () => {
  const start = "2027-01-01T00:00:00.000Z"; // +90 d = 2027-04-01T00:00:00.000Z
  it.each([
    ["1 ms before", "2027-03-31T23:59:59.999Z", false],
    ["exactly at expiry", "2027-04-01T00:00:00.000Z", true],
    ["1 ms after", "2027-04-01T00:00:00.001Z", true],
  ])("unsuccessful 90 d, %s", (_n, now, due) => {
    expect(isRetentionDue(unsuccessful(start), d(now))).toBe(due);
  });
  it("held-resolved and delivery-finished use 30 d", () => {
    const at = "2027-01-01T00:00:00.000Z";
    expect(
      isRetentionDue({ kind: "heldResolved", resolvedAt: at }, d("2027-01-30T23:59:59.999Z")),
    ).toBe(false);
    expect(
      isRetentionDue({ kind: "heldResolved", resolvedAt: at }, d("2027-01-31T00:00:00.000Z")),
    ).toBe(true);
    expect(isRetentionDue(finished(at, false), d("2027-01-31T00:00:00.000Z"))).toBe(true);
  });
});

describe("calendar-year periods", () => {
  it.each([
    // audit log: 12 calendar months
    [
      "audit, 1 ms before anniversary",
      audit("2027-03-05T10:00:00.000Z"),
      "2028-03-05T09:59:59.999Z",
      false,
    ],
    [
      "audit, at anniversary (2028 is leap, 366 d)",
      audit("2027-03-05T10:00:00.000Z"),
      "2028-03-05T10:00:00.000Z",
      true,
    ],
    [
      "audit, 365 d is not 12 months when a leap day intervenes",
      audit("2027-03-05T10:00:00.000Z"),
      "2028-03-04T10:00:00.000Z",
      false,
    ],
    [
      "audit, non-leap year is 365 d",
      audit("2026-03-05T10:00:00.000Z"),
      "2027-03-05T10:00:00.000Z",
      true,
    ],
    // leap-day anniversary rolls to 1 March
    [
      "audit 29 Feb, 28 Feb next year",
      audit("2028-02-29T00:00:00.000Z"),
      "2029-02-28T23:59:59.999Z",
      false,
    ],
    [
      "audit 29 Feb, 1 Mar next year",
      audit("2028-02-29T00:00:00.000Z"),
      "2029-03-01T00:00:00.000Z",
      true,
    ],
    // booked client: 6 calendar years from the event date
    [
      "booked, 1 ms before 6th anniversary",
      booked("2021-06-15"),
      "2027-06-14T23:59:59.999Z",
      false,
    ],
    ["booked, at 6th anniversary", booked("2021-06-15"), "2027-06-15T00:00:00.000Z", true],
    [
      "booked, 6 y of days (2191 d) is not yet due across 2 leap days",
      booked("2024-03-01"),
      "2030-02-28T00:00:00.000Z",
      false,
    ],
    [
      "booked, leap-day event, 28 Feb 6 y later",
      booked("2024-02-29"),
      "2030-02-28T23:59:59.999Z",
      false,
    ],
    [
      "booked, leap-day event, 1 Mar 6 y later",
      booked("2024-02-29"),
      "2030-03-01T00:00:00.000Z",
      true,
    ],
    ["booked, 31 Dec event", booked("2020-12-31"), "2026-12-31T00:00:00.000Z", true],
  ])("%s", (_n, record, now, due) => {
    expect(isRetentionDue(record, d(now))).toBe(due);
  });
});

describe("fail closed", () => {
  const now = d("2040-01-01T00:00:00.000Z");
  it.each([
    ["missing", null],
    ["empty", ""],
    ["free text", "not-a-date"],
    ["Feb 30 (normalised by Date)", "2026-02-30T00:00:00.000Z"],
    ["month 13", "2026-13-01T00:00:00.000Z"],
    ["hour 24", "2026-01-01T24:00:00.000Z"],
    ["non-leap 29 Feb", "2027-02-29"],
    ["no timezone", "2026-01-01T00:00:00"],
    ["offset instead of Z", "2026-01-01T00:00:00+05:30"],
    ["RFC 2822", "Fri, 01 Jan 2027 00:00:00 GMT"],
    ["epoch digits", "1735689600000"],
    ["trailing junk", "2026-01-01T00:00:00.000Zjunk"],
  ])("malformed date: %s is never due", (_n, value) => {
    expect(isRetentionDue(unsuccessful(value), now)).toBe(false);
    expect(isRetentionDue(audit(value), now)).toBe(false);
    expect(isRetentionDue(booked(value), now)).toBe(false);
  });
  it("accepts a real 29 Feb", () => {
    expect(isRetentionDue(unsuccessful("2028-02-29T00:00:00.000Z"), now)).toBe(true);
  });
  it.each([
    ["Invalid Date", new Date("nope")],
    ["non-Date", "2040-01-01" as unknown as Date],
  ])("invalid current time (%s) is never due", (_n, bad) => {
    expect(isRetentionDue(unsuccessful("2000-01-01T00:00:00.000Z"), bad)).toBe(false);
  });
  it("future start is never due", () => {
    expect(isRetentionDue(unsuccessful("2041-01-01T00:00:00.000Z"), now)).toBe(false);
  });
  it("delivery: unknown (missing) and uncertain are never due; only an explicit false is", () => {
    const at = "2000-01-01T00:00:00.000Z";
    expect(isRetentionDue(finished(at, undefined), now)).toBe(false);
    expect(isRetentionDue(finished(at, true), now)).toBe(false);
    expect(isRetentionDue(finished(null, false), now)).toBe(false);
    expect(isRetentionDue(finished(at, false), now)).toBe(true);
  });
  it("unresolved delivery has no end time and is never due", () => {
    expect(isRetentionDue(finished(null, true), now)).toBe(false);
  });
  it("unknown record kind is never due", () => {
    expect(isRetentionDue({ kind: "other" } as unknown as RetentionRecord, now)).toBe(false);
  });
});
