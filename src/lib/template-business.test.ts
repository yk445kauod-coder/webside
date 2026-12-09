import { describe, expect, it } from "vitest";
import { BUSINESS_KEYS, isBusinessKey } from "./template-business";
import { TEMPLATE_HTML } from "./template-html";
import { isTemplateKey, renderTemplate } from "./template-site";

describe("business templates", () => {
  it("are registered, gated and render", () => {
    for (const k of BUSINESS_KEYS) {
      expect(isTemplateKey(k)).toBe(true);
      expect(isBusinessKey(k)).toBe(true);
      expect(TEMPLATE_HTML[k]).toContain("<html");
      expect(renderTemplate(k, { siteName: "Nile" })).toContain("<title>Nile</title>");
    }
    expect(isBusinessKey("restaurant")).toBe(false);
  });
});
