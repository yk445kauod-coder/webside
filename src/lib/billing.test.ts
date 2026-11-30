import { describe, expect, it } from "vitest";
import { canPublish, currentSub, daysLeft, isLive, nextPeriod } from "./billing";

const now = Date.parse("2026-11-29T00:00:00Z");
const sub = (status: "pending" | "active" | "rejected", end: string | null) => ({ status, period_end: end });

describe("billing", () => {
  it("only a running active period is live", () => {
    expect(isLive(sub("active", "2026-12-10T00:00:00Z"), now)).toBe(true);
    expect(isLive(sub("active", "2026-11-01T00:00:00Z"), now)).toBe(false);
    expect(isLive(sub("pending", "2026-12-10T00:00:00Z"), now)).toBe(false);
    expect(isLive(sub("active", null), now)).toBe(false);
  });
  it("picks the live subscription that ends last; counts days", () => {
    const a = sub("active", "2026-12-05T00:00:00Z");
    const b = sub("active", "2026-12-20T00:00:00Z");
    expect(currentSub([a, b, sub("rejected", "2027-01-01T00:00:00Z")], now)).toBe(b);
    expect(daysLeft(a, now)).toBe(6);
    expect(daysLeft(sub("active", null), now)).toBe(0);
  });
  it("renewals stack on a running period; expired ones restart from now", () => {
    const n = "2026-11-29T00:00:00.000Z";
    expect(nextPeriod("2026-12-05T00:00:00.000Z", n)).toEqual({ start: "2026-12-05T00:00:00.000Z", end: "2027-01-04T00:00:00.000Z" });
    expect(nextPeriod("2026-11-01T00:00:00.000Z", n).start).toBe(n);
    expect(nextPeriod(null, n).end).toBe("2026-12-29T00:00:00.000Z");
  });
  it("publishing is open unless billing is enforced", () => {
    expect(canPublish(false, [], now)).toBe(true);
    expect(canPublish(true, [], now)).toBe(false);
    expect(canPublish(true, [sub("active", "2026-12-05T00:00:00Z")], now)).toBe(true);
  });
});
