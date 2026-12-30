// @vitest-environment node
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import type { Db, Row } from "./db/query";
import { describe, expect, it } from "vitest";
import { TIER_LIMITS, isTier, monthStart, refundUsage, takeUsage } from "./account-plans";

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

const { DatabaseSync } = createRequire(import.meta.url)("node:sqlite");

describe("usage charging", () => {
  it("stops at the limit and gives refunded units back", async () => {
    const sql = new DatabaseSync(":memory:");
    sql.exec(readFileSync("db/schema.sql", "utf8"));
    sql.exec("INSERT INTO users (id, email, password_hash) VALUES ('u', 'u@x.com', 'x')");
    const db: Db = {
      async all(q, p = []) { return sql.prepare(q).all(...(p as never[])).map((r: object) => ({ ...r })) as Row[]; },
      async run(q, p = []) { return { changes: Number(sql.prepare(q).run(...(p as never[])).changes) }; },
    };
    const first = await takeUsage(db, "u", "ai", 1);
    expect(first).not.toBeNull();
    expect(await takeUsage(db, "u", "ai", 1)).toBeNull();
    await refundUsage(db, first!);
    expect(await takeUsage(db, "u", "ai", 1)).not.toBeNull();
  });
});
