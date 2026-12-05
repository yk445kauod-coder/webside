import type { RenderedFile } from "@/lib/publish/render";

export interface ExportFile {
  path: string;
  content: string;
}

const STYLE_RE = /<style\b[^>]*>([\s\S]*?)<\/style>/gi;
const SCRIPT_RE = /<script\b(?![^>]*\bsrc=)(?![^>]*type="(?:application\/ld\+json|module|importmap)")[^>]*>([\s\S]*?)<\/script>/gi;

/** `sites/<slug>/about/index.html` -> `about/index.html`. */
const rel = (slug: string, p: string) => p.replace(new RegExp(`^sites/${slug}/`), "");

/** Links the publisher prefixed with /<slug>/ become relative, so the folder works from anywhere. */
function relink(html: string, slug: string, depth: number): string {
  const up = depth ? "../".repeat(depth) : "./";
  return html.replace(new RegExp(`(href|src|action)="/${slug}/`, "g"), `$1="${up}`);
}

/** One self-contained HTML file: the home page with its stylesheet inlined. */
export function singleHtml(files: RenderedFile[], slug: string, css: string): string {
  const home = files.find((f) => rel(slug, f.path) === "index.html");
  let html = home ? home.content : "";
  html = relink(html, slug, 0);
  if (css) html = html.replace(/<link[^>]*href="\/_site\/site\.css"[^>]*>/i, () => `<style>${css}</style>`);
  return html;
}

/** A folder with index.html (+ other pages), style.css and script.js next to every page. */
export function folderExport(files: RenderedFile[], slug: string, css: string): ExportFile[] {
  const out: ExportFile[] = [];
  for (const f of files) {
    const path = rel(slug, f.path);
    const dir = path.includes("/") ? path.slice(0, path.lastIndexOf("/") + 1) : "";
    const depth = dir ? dir.split("/").filter(Boolean).length : 0;
    let html = relink(f.content, slug, depth);
    let styles = css && /href="\/_site\/site\.css"/.test(html) ? css + "\n" : "";
    html = html.replace(/<link[^>]*href="\/_site\/site\.css"[^>]*>/i, "");
    html = html.replace(STYLE_RE, (_m, body: string) => {
      styles += body + "\n";
      return "";
    });
    let scripts = "";
    html = html.replace(SCRIPT_RE, (_m, body: string) => {
      scripts += body + ";\n";
      return "";
    });
    if (styles.trim()) {
      html = html.replace("</head>", `<link rel="stylesheet" href="style.css"></head>`);
      out.push({ path: `${dir}style.css`, content: styles });
    }
    if (scripts.trim()) {
      html = html.replace("</body>", `<script src="script.js"></script></body>`);
      out.push({ path: `${dir}script.js`, content: scripts });
    }
    out.push({ path, content: html });
  }
  return out;
}
