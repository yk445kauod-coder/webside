import { describe, expect, it } from "vitest";
import { TEMPLATE_CATALOG, listSlots, renderTemplate } from "./template-site";
import { FONT_VARS } from "./template-extras";

describe("every catalog template", () => {
  for (const t of TEMPLATE_CATALOG) {
    it(`${t.key} has slots, font vars and renders`, () => {
      const s = listSlots(t.key);
      expect(s.texts.length).toBeGreaterThan(5);
      expect(FONT_VARS[t.key]).toBeTruthy();
      const html = renderTemplate(t.key, { dir: "ltr", siteName: "Test Co" });
      expect(html).toContain("<html");
      expect(html).not.toContain("mmrahmanbappi");
    });
  }
});
