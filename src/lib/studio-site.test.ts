// @vitest-environment node
import { describe, expect, it } from "vitest";
import { STARTER } from "./studio";
import { isSlug, parseMenu, priceOrder, publishedHtml } from "./studio-site";

describe("studio site", () => {
  const menu = parseMenu("قهوة | لاتيه | 60\nbad line\nقهوة | موكا | -1");
  it("parses the menu and ignores bad lines", () => {
    expect(menu).toEqual([{ cat: "قهوة", name: "لاتيه", price: 60 }]);
  });
  it("prices orders from the stored menu only", () => {
    expect(priceOrder(menu, [{ name: "لاتيه", qty: 2, price: 1 }])?.total).toBe(120);
    expect(priceOrder(menu, [{ name: "مش موجود", qty: 1 }])).toBeNull();
    expect(priceOrder(menu, [{ name: "لاتيه", qty: 0 }])).toBeNull();
  });
  it("injects config without letting the menu break out of the script", () => {
    const html = publishedHtml({ slug: "abc", files: STARTER, phone: "", menu: [{ cat: "x", name: "</script><b>", price: 1 }] }, "https://a.test");
    expect(html).not.toContain("</script><b>");
    expect(html).toContain("https://a.test/api/studio/abc/order");
  });
  it("validates addresses", () => {
    expect(isSlug("my-cafe")).toBe(true);
    expect(isSlug("../x")).toBe(false);
  });
});
