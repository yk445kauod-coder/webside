import { describe, expect, it } from "vitest";
import { DEFAULT_PRICING, normalizePricing, amountFor } from "@/lib/pricing";
import { normalizeMethods } from "@/lib/pay-config";
import { normalizeIntegrations } from "@/lib/integrations";

describe("pricing", () => {
  it("falls back to defaults for junk", () => {
    expect(normalizePricing(null)).toEqual(DEFAULT_PRICING);
    expect(normalizePricing("x").plans.menu.hosting).toBe(DEFAULT_PRICING.plans.menu.hosting);
  });
  it("clamps and accepts numeric strings", () => {
    const p = normalizePricing({ plans: { menu: { hosting: "120", setup: -5, pages: 9999 } }, annualFreeMonths: 99 });
    expect(p.plans.menu.hosting).toBe(120);
    expect(p.plans.menu.setup).toBe(0);
    expect(p.plans.menu.pages).toBe(100);
    expect(p.annualFreeMonths).toBe(11);
  });
  it("first payment carries setup", () => {
    const p = normalizePricing({ plans: { menu: { setup: 500, hosting: 50 } } });
    expect(amountFor(p, "menu", true)).toBe(550);
    expect(amountFor(p, "menu", false)).toBe(50);
  });
});

describe("methods and integrations", () => {
  it("cleans methods", () => {
    const m = normalizeMethods([{ label: "Vodafone Cash", kind: "wallet", account: " 010 " }, { label: "" }, { label: "Vodafone Cash" }]);
    expect(m.map((x) => x.id)).toEqual(["vodafone-cash", "vodafone-cash-2"]);
    expect(m[0].account).toBe("010");
  });
  it("only keeps https urls", () => {
    const i = normalizeIntegrations([{ name: "A", url: "http://x.com" }, { name: "B", url: "https://mcp.example.com/sse", type: "mcp" }]);
    expect(i[0].url).toBe("");
    expect(i[1].url).toBe("https://mcp.example.com/sse");
  });
});
