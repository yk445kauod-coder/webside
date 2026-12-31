// @vitest-environment node
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { describe, expect, it } from "vitest";
import type { Db, Row } from "./db/query";
import { accountTier } from "./account-plans";
import { createOrder, listOrders, reviewOrder } from "./account-orders";

const { DatabaseSync } = createRequire(import.meta.url)("node:sqlite");

describe("account orders", () => {
  it("allows one pending order and lifts the tier only on approval", async () => {
    const sql = new DatabaseSync(":memory:");
    sql.exec(readFileSync("db/schema.sql", "utf8"));
    sql.exec("INSERT INTO users (id, email, password_hash) VALUES ('u', 'u@x.com', 'x')");
    const db: Db = {
      async all(q, p = []) { return sql.prepare(q).all(...(p as never[])).map((r: object) => ({ ...r })) as Row[]; },
      async run(q, p = []) { return { changes: Number(sql.prepare(q).run(...(p as never[])).changes) }; },
    };
    expect(await createOrder(db, "u", "dynamic", 2000, "ref1")).toBe(true);
    expect(await createOrder(db, "u", "agency", 9999, "ref2")).toBe(false);
    expect(await accountTier(db, "u")).toBe("starter");
    const [order] = await listOrders(db, "u");
    expect(await reviewOrder(db, order.id, true)).toBe(true);
    expect(await accountTier(db, "u")).toBe("growth");
    expect(await reviewOrder(db, order.id, false)).toBe(false);
  });
});
