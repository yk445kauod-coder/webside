import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

/** Cloudflare Pages only sends a request to the worker if it matches scripts/build-pages.mjs `include`; a route missing there is a live 404. */
describe("Pages _routes.json include-list", () => {
  const script = readFileSync("scripts/build-pages.mjs", "utf8");
  const include = [...script.slice(script.indexOf("const include = [")).matchAll(/"(\/[^"]*)"/g)].map((m) => m[1]);
  const covered = (p: string) => include.some((r) => r === p || (r.endsWith("/*") && (p === r.slice(0, -2) || p.startsWith(r.slice(0, -1)))));

  function routes(dir: string, base = ""): string[] {
    const out: string[] = [];
    for (const name of readdirSync(dir)) {
      const full = join(dir, name);
      if (!statSync(full).isDirectory()) continue;
      const seg = /^\(.*\)$/.test(name) ? "" : "/" + name;
      const files = readdirSync(full);
      const path = base + seg;
      if (files.some((f) => /^(page|route)\.tsx?$/.test(f))) out.push(path || "/");
      out.push(...routes(full, path));
    }
    return out;
  }

  it("covers every route the app serves", () => {
    const all = [...routes("src/app"), "/"];
    const missing = [...new Set(all)].filter((p) => !covered(p));
    expect(missing).toEqual([]);
  });
});

describe("metadata routes", () => {
  it("serves robots.txt and sitemap.xml through the worker", () => {
    const script = readFileSync("scripts/build-pages.mjs", "utf8");
    for (const p of ["/robots.txt", "/sitemap.xml"]) expect(script).toContain(`"${p}"`);
  });
});
