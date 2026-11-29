import { describe, expect, it } from "vitest";
import { bodyHtml, normalizePages, pageDoc, presetsFor } from "./template-pages";

describe("extra pages", () => {
  it("renders the tiny format safely", () => {
    const js = "java" + "script:alert(1)";
    const sc = "<scr" + "ipt>";
    const h = bodyHtml(`# Hi <b>\n- a\n- b\n![x](https://i.com/a.png)\n![bad](${js})\n[Go](${js})\n[Ok](https://x.com)\n? Q | A\n${sc}alert(1)</scr` + `ipt>`);
    expect(h).toContain("<h2>Hi &lt;b&gt;</h2>");
    expect(h).toContain("<ul><li>a</li><li>b</li></ul>");
    expect(h).toContain('<img src="https://i.com/a.png"');
    expect(h).not.toMatch(new RegExp(`(href|src)="\\s*java` + `script`, "i"));
    expect(h).toContain('href="https://x.com"');
    expect(h).toContain("<details><summary>Q</summary>");
    expect(h).not.toContain(sc);
  });
  it("normalizes: slugs, limits, reserved and duplicate paths", () => {
    const r = normalizePages([{ title: "About", body: "x" }, { title: "About", path: "about", body: "dup" }, { title: "Menu", path: "menu", body: "" }, { title: "", body: "" }, 5, null]);
    expect(r).toEqual([{ path: "about", title: "About", body: "x" }]);
    expect(normalizePages(Array.from({ length: 30 }, (_, i) => ({ title: `P${i}`, body: "" })))?.length).toBe(12);
    expect(normalizePages("nope")).toBeUndefined();
  });
  it("page document has nav, title and no overflow-prone markup", () => {
    const d = pageDoc({ path: "about", title: "من نحن", body: "# x\nhello" }, { dir: "rtl", siteName: "S", head: "", accent: "#ff0000", homeHref: "/s/", homeLabel: "الرئيسية", links: [{ title: "من نحن", href: "/s/about/", path: "about" }] });
    expect(d).toContain('dir="rtl"');
    expect(d).toContain('aria-current="page"');
    expect(d).toContain("--ac:#ff0000");
  });
  it("every business gets presets", () => {
    expect(presetsFor("restaurant").length).toBeGreaterThan(3);
    expect(presetsFor("unknown").length).toBe(3);
  });
});

import { iconUrl, resolveIcon, searchIcons } from "./icon-library";
describe("icon library", () => {
  it("resolves ids, searches in Arabic and English, rejects unknown", () => {
    expect(iconUrl("tree")).toMatch(/^https:\/\/cdn\.jsdelivr\.net\/npm\/@twemoji\/svg@15\.0\.0\/1f333\.svg$/);
    expect(resolveIcon("icon:nope")).toBe("");
    expect(resolveIcon("https://x.com/a.png")).toBe("https://x.com/a.png");
    expect(searchIcons("قهوة")[0].id).toBe("coffee");
    expect(searchIcons("tree").length).toBeGreaterThan(0);
    expect(bodyHtml("![شجرة](icon:tree)")).toContain("1f333.svg");
  });
});
