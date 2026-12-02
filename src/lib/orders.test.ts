import { describe, expect, it } from "vitest";
import { cleanOrder } from "./orders";
import { menuHtml, normalizeMenu } from "./template-extras";

const menu = normalizeMenu({ title: "m", currency: "ج", orders: true, categories: [{ name: "c", items: [{ name: "قهوة", price: "٤٥" }] }] })!;

describe("orders", () => {
  it("recomputes the total and rejects junk", () => {
    const o = cleanOrder({ name: " Ali ", phone: "0100 000 0000", total: 1, items: [{ n: "a", q: 2, p: 10.5 }, { n: "", q: 1, p: 1 }, { n: "b", q: 500, p: 1 }] });
    expect(o?.total).toBe(21);
    expect(o?.items).toHaveLength(1);
    expect(cleanOrder({ name: "x", phone: "12", items: [{ n: "a", q: 1, p: 1 }] })).toBeNull();
    expect(cleanOrder({ name: "x", phone: "01000000000", items: [] })).toBeNull();
  });
  it("menu ordering is opt-in and its script is valid JS", () => {
    expect(menuHtml(menu, "rtl")).not.toContain("wo-bar");
    const h = menuHtml(menu, "rtl", "https://x/api/orders/s");
    expect(h).toContain('data-order="https://x/api/orders/s"');
    for (const m of h.matchAll(/<script>([\s\S]*?)<\/script>/g)) expect(() => new Function(m[1])).not.toThrow();
    expect(menuHtml({ ...menu, orders: false }, "rtl", "https://x/y")).not.toContain("data-order");
  });
});
