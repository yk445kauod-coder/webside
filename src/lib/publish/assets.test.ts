import { describe, expect, it } from "vitest";
import { extractImages } from "./assets";
import { renderSite } from "./render";
import { safeImageSrc } from "../safe-url";
import { sanitizeItems } from "../../puck/sanitize";
import type { SiteSnapshot } from "../types/blocks";

const PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==";
const page = (blocks: unknown[]): SiteSnapshot => ({ home: { title: "Home", path: "/", blocks: blocks as never } });
const img = (src: string) => ({ type: "Image", props: { id: "i1", src, alt: "x", caption: "" } });

describe("uploaded images", () => {
  it("accepts base64 raster images and rejects svg / scripts", () => {
    expect(safeImageSrc(PNG)).toBe(PNG);
    expect(safeImageSrc("data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=")).toBe("");
    expect(safeImageSrc("data:text/html;base64,PHNjcmlwdD4=")).toBe("");
  });

  it("keeps a data image through sanitising (no 5000-char truncation)", () => {
    const big = "data:image/webp;base64," + "A".repeat(60_000);
    const r = sanitizeItems([img(big)]);
    expect(r.ok && JSON.stringify(r.items)).toContain(big);
  });

  it("turns data urls into files under sites/<slug>/assets and rewrites the pages", async () => {
    const out = await extractImages("my-shop", page([img(PNG), img(PNG)]));
    if ("error" in out) throw new Error(out.error);
    expect(out.assets).toHaveLength(1);
    const a = out.assets[0];
    expect(a.path).toMatch(/^sites\/my-shop\/assets\/[0-9a-f]{16}\.png$/);
    expect(a.encoding).toBe("base64");
    expect(a.content).toBe(PNG.split(",")[1]);
    const json = JSON.stringify(out.pages);
    expect(json).not.toContain("data:image");
    expect(json).toContain(`/my-shop/assets/${a.path.split("/").pop()}`);
    const site = renderSite("my-shop", "Shop", out.pages);
    if ("error" in site) throw new Error(site.error);
    expect(site.files[0].content).toContain(`src="/my-shop/assets/`);
    expect(site.files[0].content).not.toContain("base64,");
  });

  it("leaves a site without uploads untouched and rejects oversized totals", async () => {
    const p = page([img("https://x.test/a.png")]);
    const out = await extractImages("s", p);
    expect("error" in out).toBe(false);
    if (!("error" in out)) {
      expect(out.assets).toHaveLength(0);
      expect(out.pages).toBe(p);
    }
    const huge = "data:image/png;base64," + "A".repeat(12_000_000);
    const many = await extractImages("s", page([img(huge), img(huge.replace("AAAA", "AAAB"))]));
    expect("error" in many).toBe(true);
  });
});
