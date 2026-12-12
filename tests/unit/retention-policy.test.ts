import { describe, expect, it } from "vitest";
import { isRetentionDue, type RetentionRecord } from "../../src/worker/retention-policy";

const now = new Date("2027-06-01T00:00:00.000Z");
const ago = (days: number) => new Date(now.getTime() - days * 86_400_000).toISOString();

describe("retention policy", () => {
  it.each<[string, RetentionRecord, boolean]>([
    ["unsuccessful at 89 days", { kind: "unsuccessful", unsuccessfulAt: ago(89) }, false],
    ["unsuccessful at 90 days", { kind: "unsuccessful", unsuccessfulAt: ago(90) }, true],
    ["held resolved at 29 days", { kind: "heldResolved", resolvedAt: ago(29) }, false],
    ["held resolved at 30 days", { kind: "heldResolved", resolvedAt: ago(30) }, true],
    [
      "delivery finished at 30 days",
      { kind: "deliveryFinished", deliveredOrFailedAt: ago(30) },
      true,
    ],
    [
      "uncertain delivery is never due",
      { kind: "deliveryFinished", deliveredOrFailedAt: ago(400), deliveryUncertain: true },
      false,
    ],
    ["booked client at 5 years", { kind: "bookedClient", eventDate: ago(5 * 365) }, false],
    ["booked client at 7 years", { kind: "bookedClient", eventDate: ago(7 * 365) }, true],
    ["audit log at 364 days", { kind: "auditLog", createdAt: ago(364) }, false],
    ["audit log at 365 days", { kind: "auditLog", createdAt: ago(365) }, true],
    ["missing start date", { kind: "unsuccessful", unsuccessfulAt: null }, false],
    ["malformed date", { kind: "auditLog", createdAt: "not-a-date" }, false],
    ["future date", { kind: "unsuccessful", unsuccessfulAt: ago(-5) }, false],
  ])("%s -> due %s", (_name, record, due) => {
    expect(isRetentionDue(record, now)).toBe(due);
  });
});
