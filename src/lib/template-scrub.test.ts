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
