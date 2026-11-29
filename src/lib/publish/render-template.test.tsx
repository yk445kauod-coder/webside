import { describe, expect, it } from "vitest";
import { renderSite } from "./render";
import { makeTemplateBlock } from "@/lib/template-site";
import type { SiteSnapshot } from "@/lib/types/blocks";

describe("renderSite with a ready-made template page", () => {
  it("publishes the template's own HTML with the customer's text and no promo bar", () => {
    const block = makeTemplateBlock("cafe", { 5: "Cairo Beans" }, {}, "rtl");
    const pages = { home: { title: "Home", path: "/", blocks: [block] } } as unknown as SiteSnapshot;
    const r = renderSite("cairo-beans", "Cairo Beans", pages);
    expect("files" in r).toBe(true);
    if (!("files" in r)) return;
    expect(r.files).toHaveLength(1);
    expect(r.files[0].path).toBe("sites/cairo-beans/index.html");
    expect(r.files[0].content).toContain("Cairo Beans");
    expect(r.files[0].content).toContain('dir="rtl"');
    expect(r.files[0].content).not.toContain("template-bar");
    expect(r.files[0].content).not.toContain('"Free HTML Templates"');
    expect(r.files[0].content).not.toContain("data-ws-t");
  });

  const bigMenu = (n: number) => ({
    title: "Menu",
    currency: "EGP",
    categories: [{ name: "Drinks", items: Array.from({ length: n }, (_, i) => ({ name: `Item ${i}`, price: String(10 + i), desc: "", img: "", rec: i < 3, off: false, ing: "" })) }],
  });
  it("a big menu gets its own searchable page; the home page links to it", () => {
    const block = makeTemplateBlock("cafe", {}, {}, "ltr", { menu: bigMenu(60) });
    const pages = { home: { title: "Home", path: "/", blocks: [block] } } as unknown as SiteSnapshot;
    const r = renderSite("cafe-x", "Cafe X", pages);
    if (!("files" in r)) throw new Error("render failed");
    expect(r.files.map((f) => f.path).sort()).toEqual(["sites/cafe-x/index.html", "sites/cafe-x/menu/index.html"]);
    const home = r.files.find((f) => f.path.endsWith("cafe-x/index.html"))!.content;
    const page = r.files.find((f) => f.path.endsWith("menu/index.html"))!.content;
    expect(home).toContain('href="/cafe-x/menu/"');
    expect(home).not.toContain('id="ws-menu"');
    expect(page).toContain('type="search"');
    expect(page).toContain("Item 59");
    expect(page).toContain('href="/cafe-x/"');
  });
  it("a small menu stays on the home page", () => {
    const block = makeTemplateBlock("cafe", {}, {}, "ltr", { menu: bigMenu(5) });
    const pages = { home: { title: "Home", path: "/", blocks: [block] } } as unknown as SiteSnapshot;
    const r = renderSite("cafe-x", "Cafe X", pages);
    if (!("files" in r)) throw new Error("render failed");
    expect(r.files).toHaveLength(1);
    expect(r.files[0].content).toContain('id="ws-menu"');
  });

  it("extra pages publish as real pages and the home page links to them", () => {
    const pages2 = [{ path: "about", title: "About", body: "# Hello\nWorld" }, { path: "faq", title: "FAQ", body: "? A | B" }];
    const block = makeTemplateBlock("cafe", {}, {}, "ltr", { pages: pages2 });
    const pages = { home: { title: "Home", path: "/", blocks: [block] } } as unknown as SiteSnapshot;
    const r = renderSite("cafe-x", "Cafe X", pages);
    if (!("files" in r)) throw new Error("render failed");
    expect(r.files.map((f) => f.path).sort()).toEqual(["sites/cafe-x/about/index.html", "sites/cafe-x/faq/index.html", "sites/cafe-x/index.html"]);
    const home = r.files.find((f) => f.path === "sites/cafe-x/index.html")!.content;
    expect(home).toContain('href="/cafe-x/about/"');
    const about = r.files.find((f) => f.path.includes("about"))!.content;
    expect(about).toContain("<h2>Hello</h2>");
    expect(about).toContain('href="/cafe-x/faq/"');
  });
});
