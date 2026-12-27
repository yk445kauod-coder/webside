import { describe, expect, it } from "vitest";
import { renderTemplate } from "./template-site";

describe("customer site hides invented example content", () => {
  const html = renderTemplate("restaurant", { siteName: "مطعم النيل", dir: "rtl" });
  it("replaces the example currency symbol in scripts", () => {
    expect(html).not.toMatch(/£\$\{/);
    expect(html).toContain("ج.م ${");
  });
  it("hides hours, open-now line, diet tags and reviews", () => {
    const m = html.match(/<style id="ws-noexample">([^<]*)<\/style>/);
    expect(m?.[1]).toMatch(/#hrs.*#open.*\.tg.*\.rv/);
  });
  it("leaves the editor preview (no siteName) untouched", () => {
    expect(renderTemplate("restaurant", {})).not.toContain("ws-noexample");
  });
});
