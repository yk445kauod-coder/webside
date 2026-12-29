import { describe, expect, it } from "vitest";
import { TIER_LIMITS, isTier, monthStart } from "./account-plans";

describe("account plans", () => {
  it("matches the agreed limits", () => {
    expect(TIER_LIMITS.starter).toEqual({ sites: 2, edits: 3, credits: 50 });
    expect(TIER_LIMITS.growth).toEqual({ sites: 5, edits: 10, credits: 200 });
    expect(TIER_LIMITS.unlimited.sites).toBeNull();
  });
  it("counts from the first of the month (UTC)", () => {
    expect(monthStart(new Date("2026-12-29T23:00:00Z"))).toBe("2026-12-01T00:00:00.000Z");
  });
  it("rejects unknown tiers", () => {
    expect(isTier("growth")).toBe(true);
    expect(isTier("menu")).toBe(false);
  });
});
