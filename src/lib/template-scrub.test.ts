import { describe, expect, it } from "vitest";
import { exampleBrand, scrubMeta, scrubTexts } from "./template-scrub";
import { TEMPLATE_HTML } from "./template-html";
import { renderTemplate } from "./template-site";

describe("template scrub", () => {
  it("strips the author's SEO, JSON-LD and links from every template", () => {
    for (const key of Object.keys(TEMPLATE_HTML)) {
      const out = renderTemplate(key, { siteName: "Nile Cafe" });
      expect(out, key).not.toMatch(/mmrahmanbappi/i);
      expect(out, key).not.toMatch(/ld\+json/i);
      expect(out, key).not.toMatch(/rel="canonical"/i);
      expect(out, key).not.toMatch(/href="(tel|mailto):/i);
      expect(out, key).toContain("<title>Nile Cafe</title>");
      expect(out, key).not.toContain(exampleBrand(TEMPLATE_HTML[key]) || "§§§");
    }
  });
  it("keeps owner overrides and replaces leftovers", () => {
    const r = scrubTexts(["Osteria Lume since 1999", "Call 01273 555 018", "mail ciao@x.com", "Hello"], { "3": "Hi" }, "Osteria Lume", "Nile");
    expect(r["0"]).toBe("Nile since 1999");
    expect(r["1"]).toBe("Call —");
    expect(r["2"]).toBe("mail —");
    expect(r["3"]).toBe("Hi");
  });
  it("metadata description becomes the site name", () => {
    expect(scrubMeta('<head><title>X | Y</title><meta name="description" content="Free template"></head>', "Nile")).toContain('content="Nile"');
  });
});

describe("example prices and reviews", () => {
  it("blanks money in slots", async () => {
    const { scrubTexts } = await import("./template-scrub");
    const o = scrubTexts(["$4.50", "£39", "From €20k", "Free over $150", "hello"], {}, "", "");
    expect(o).toEqual({ 0: "—", 1: "—", 2: "From —", 3: "Free over —" });
  });
  it("every template stays free of example prices and fake reviews", async () => {
    const { renderTemplate } = await import("./template-site");
    const { TEMPLATE_HTML } = await import("./template-html");
    for (const k of Object.keys(TEMPLATE_HTML)) {
      const h = renderTemplate(k, { siteName: "نور", dir: "rtl" } as never);
      const txt = h.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, " ").replace(/<[^>]+>/g, " ");
      expect(txt, k).not.toMatch(/[$€£]\s?\d/);
      expect(h, k).not.toContain("mmrahmanbappi");
    }
    expect(renderTemplate("shop", { siteName: "نور" } as never)).toContain('id="ws-norev"');
  });
});

describe("example prose", () => {
  it("never shows example sentences on a customer site", async () => {
    const { scrubTexts, exampleLeft } = await import("./template-scrub");
    const slots = ["Home", "We bake fresh sourdough every morning in Boston", "Order now"];
    expect(scrubTexts(slots, {}, "", "نور")).toEqual({ 1: "اكتب نصك هنا" });
    expect(scrubTexts(slots, {}, "", "Nour", false)).toEqual({ 1: "Write your text here" });
    expect(scrubTexts(slots, { 1: "خبزنا طازج" }, "", "نور")).toEqual({ 1: "خبزنا طازج" });
    expect(exampleLeft(slots, {})).toEqual([1]);
    expect(exampleLeft(slots, { 1: "خبزنا طازج" })).toEqual([]);
  });
});

describe("brand split across elements", () => {
  it("replaces every piece of the example name", async () => {
    const { renderTemplate } = await import("./template-site");
    for (const [k, w] of [["autorepair", "Torque"], ["travel", "Far"], ["restaurant", "Osteria"], ["hotel", "PALMERA"]] as const) {
      const html = renderTemplate(k, { siteName: "النور", dir: "rtl" }).replace(/<(script|style)[\s\S]*?<\/\1>/g, "");
      expect(html.toLowerCase(), k).not.toContain(w.toLowerCase());
    }
  });
});

describe("template credits", () => {
  it("removes photo and template credits from every template", async () => {
    const { TEMPLATE_CATALOG, renderTemplate } = await import("./template-site");
    for (const t of TEMPLATE_CATALOG) {
      const h = renderTemplate(t.key, { siteName: "النور" }).replace(/<(script|style)[\s\S]*?<\/\1>/g, "");
      expect(h, t.key).not.toMatch(/Free HTML Templates|>Unsplash<|Photos:/);
    }
  });
});
