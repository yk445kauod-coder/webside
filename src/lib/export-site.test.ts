import { describe, expect, it } from "vitest";
import { folderExport, singleHtml } from "@/lib/export-site";
import { crc32, zipStore } from "@/lib/zip";
import { canExport } from "@/lib/billing";

const page = (extra = "") =>
  `<!doctype html><html><head><style>a{color:red}</style><link rel="stylesheet" href="/_site/site.css"></head><body><a href="/shop/about/">x</a><script>console.log(1)</script><script type="application/ld+json">{}</script>${extra}</body></html>`;
const files = [
  { path: "sites/shop/index.html", content: page() },
  { path: "sites/shop/about/index.html", content: page() },
];

describe("export", () => {
  it("builds one compact html with css inlined and relative links", () => {
    const h = singleHtml(files, "shop", "body{margin:0}");
    expect(h).toContain("<style>body{margin:0}</style>");
    expect(h).not.toContain("/_site/site.css");
    expect(h).toContain('href="./about/"');
  });
  it("splits css and js out of each page", () => {
    const out = folderExport(files, "shop", "body{margin:0}");
    const paths = out.map((f) => f.path).sort();
    expect(paths).toEqual(["about/index.html", "about/script.js", "about/style.css", "index.html", "script.js", "style.css"]);
    const about = out.find((f) => f.path === "about/index.html")!.content;
    expect(about).toContain('href="style.css"');
    expect(about).toContain('src="script.js"');
    expect(about).toContain('href="../about/"');
    expect(about).toContain("application/ld+json");
    expect(out.find((f) => f.path === "style.css")!.content).toContain("body{margin:0}");
  });
  it("zip has a valid layout", () => {
    expect(crc32(new TextEncoder().encode("123456789"))).toBe(0xcbf43926);
    const z = zipStore([{ path: "a.txt", data: "hi" }]);
    const v = new DataView(z.buffer);
    expect(v.getUint32(0, true)).toBe(0x04034b50);
    expect(v.getUint32(z.length - 22, true)).toBe(0x06054b50);
    expect(v.getUint16(z.length - 22 + 10, true)).toBe(1);
  });
  it("export follows the paid plan when billing is on", () => {
    expect(canExport(false, [])).toBe(true);
    expect(canExport(true, [])).toBe(false);
    expect(canExport(true, [{ status: "pending" }])).toBe(false);
    expect(canExport(true, [{ status: "active" }])).toBe(true);
  });
});
