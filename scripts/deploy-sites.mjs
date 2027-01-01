// Deploys each published site as its own Cloudflare Pages project, on an origin separate from the
// app and its session cookie. Run after scripts/build-pages.mjs. A failure (for example the project
// limit) leaves the site on the shared address.
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const APP = "https://web-side.pages.dev";

// /api calls made by a published page are forwarded to the app, without cookies.
const worker = `export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (!["/api/orders/", "/api/forms/", "/api/sites/"].some((p) => url.pathname.startsWith(p))) return env.ASSETS.fetch(req);
    const headers = new Headers(req.headers);
    headers.delete("cookie");
    headers.delete("origin");
    const res = await fetch("${APP}" + url.pathname + url.search, { method: req.method, headers, body: req.body, redirect: "manual" });
    const out = new Response(res.body, res);
    out.headers.delete("set-cookie");
    return out;
  },
};
`;

const wrangler = (args) => execFileSync("npx", ["wrangler", ...args], { stdio: "inherit" });
const slugs = existsSync("sites")
  ? readdirSync("sites", { withFileTypes: true }).filter((e) => e.isDirectory() && /^[a-z0-9][a-z0-9-]*$/.test(e.name)).map((e) => e.name)
  : [];
let failed = 0;
for (const slug of slugs) {
  if (!existsSync(join("pages-out", slug))) continue;
  const project = `ws-${slug}`.slice(0, 58).replace(/-+$/, "");
  const dir = mkdtempSync(join(tmpdir(), "site-"));
  cpSync(join("pages-out", slug), join(dir, slug), { recursive: true });
  mkdirSync(join(dir, "_site"));
  cpSync("pages-out/_site/site.css", join(dir, "_site", "site.css"));
  writeFileSync(join(dir, "_redirects"), `/ /${slug}/ 302\n`);
  writeFileSync(join(dir, "_worker.js"), worker);
  try {
    try {
      wrangler(["pages", "project", "create", project, "--production-branch", "main"]);
    } catch {
      // Already exists; the deploy below reports any real problem.
    }
    wrangler(["pages", "deploy", dir, "--project-name", project, "--branch", "main"]);
  } catch {
    failed++;
    console.log(`::warning::Could not deploy ${slug} as its own project; it stays at ${APP}/${slug}/`);
  }
}
console.log(`${slugs.length - failed}/${slugs.length} sites deployed as separate projects`);
