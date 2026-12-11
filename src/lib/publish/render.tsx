import { renderToStaticMarkup } from "react-dom/server.edge";
import { SiteDocument, type NavItem } from "@/components/preview/site-document";
import type { SiteSnapshot } from "@/lib/types/blocks";
import { pathSegments } from "./slug";
import { toItems } from "@/puck/legacy";
import { normalizePages } from "@/lib/template-pages";
import { wireForms } from "@/lib/forms";
import { getTemplateBlock, renderExtraPage, renderMenuPage, renderTemplate, wantsMenuPage } from "@/lib/template-site";

export interface RenderedFile {
  /** Path inside the repo, e.g. sites/my-shop/about/index.html */
  path: string;
  content: string;
  /** "base64" for binary files (uploaded images); text otherwise. */
  encoding?: "base64";
}

/** 1.5 MB of HTML per site keeps the shared repo and the Pages deploy small. */
export const MAX_SITE_BYTES = 1_500_000;

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Root-relative links written by the customer must stay inside /<slug>/. */
/** Published pages load the brand fonts themselves (they are not rendered by the app layout). */
const FONT_HEAD =
  `<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>` +
  `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600;9..144,700&family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&family=IBM+Plex+Sans:wght@400;500;600&display=swap">` +
  `<style>:root{--font-ws-sans:"IBM Plex Sans";--font-ws-arabic:"IBM Plex Sans Arabic";--font-ws-display:"Fraunces"}</style>`;

/** True when most letters are Arabic, so the page gets lang="ar" dir="rtl". */
export function isArabic(text: string): boolean {
  const ar = (text.match(/[\u0600-\u06FF]/g) ?? []).length;
  const la = (text.match(/[A-Za-z]/g) ?? []).length;
  return ar > 0 && ar >= la;
}

export function prefixLinks(html: string, slug: string): string {
  return html.replace(/href="\/(?!\/)([^"]*)"/g, (_m, rest: string) => `href="/${slug}/${rest}"`);
}

type Blocks = SiteSnapshot[string]["blocks"];

const clean = (t: string, max: number) => {
  const v = t.replace(/\s+/g, " ").trim();
  return v.length > max ? v.slice(0, max - 1).trimEnd() + "\u2026" : v;
};

/** A search/social description taken from the page's own words (first hero subtitle or paragraph). */
export function pageDescription(blocks: Blocks): string {
  for (const it of toItems(blocks as unknown[])) {
    const p = it.props as Record<string, unknown>;
    const txt = typeof p.description === "string" ? p.description : typeof p.text === "string" && it.type === "Text" ? p.text : "";
    const plain = txt.replace(/<[^>]*>/g, " ");
    if (plain.trim()) return clean(plain, 160);
  }
  for (const b of blocks) {
    if (!("kind" in b)) continue;
    if (b.kind === "hero" && b.subtitle.trim()) return clean(b.subtitle, 160);
    if (b.kind === "paragraph" && b.text.trim()) return clean(b.text, 160);
  }
  return "";
}

/** First http(s) image on the page, used as the social-share preview. */
export function pageImage(blocks: Blocks): string {
  for (const it of toItems(blocks as unknown[])) {
    const p = it.props as { src?: unknown; image?: { source?: { src?: unknown } } };
    const src = typeof p.src === "string" ? p.src : p.image?.source?.src;
    if (typeof src === "string" && /^https?:\/\//i.test(src)) return src;
  }
  for (const b of blocks) {
    if (!("kind" in b)) continue;
    if (b.kind === "image" && /^https?:\/\//i.test(b.src)) return b.src;
    if (b.kind === "menu") {
      for (const c of b.categories) {
        const first = c.items.find((i) => /^https?:\/\//i.test(i.image));
        if (first) return first.image;
      }
    }
    if (b.kind === "gallery") {
      const first = b.images.find((i) => /^https?:\/\//i.test(i.src));
      if (first) return first.src;
    }
  }
  return "";
}

export function renderSite(
  slug: string,
  siteName: string,
  pages: SiteSnapshot,
  origin = "https://web-side.pages.dev",
): { files: RenderedFile[] } | { error: string } {
  const entries = Object.values(pages);
  const resolved: { title: string; segs: string[]; blocks: (typeof entries)[number]["blocks"] }[] = [];
  const seen = new Set<string>();
  for (const p of entries) {
    const segs = pathSegments(p.path);
    if (!segs) return { error: `Page "${p.title}" has an unusable address (${p.path}).` };
    const k = segs.join("/");
    if (seen.has(k)) return { error: `Two pages share the address /${k}.` };
    seen.add(k);
    resolved.push({ title: p.title, segs, blocks: p.blocks });
  }
  if (!seen.has("")) return { error: "The site needs a home page at /." };
  resolved.sort((a, b) => a.segs.length - b.segs.length || a.segs.join("/").localeCompare(b.segs.join("/")));

  // Root-relative on purpose: prefixLinks() adds /<slug> to every such link in one place.
  const href = (segs: string[]) => `/${segs.length ? segs.join("/") + "/" : ""}`;
  const files: RenderedFile[] = [];
  let total = 0;
  for (const page of resolved) {
    // A page made from a ready-made template is published as that template's own HTML.
    const tpl = getTemplateBlock(page.blocks);
    if (tpl) {
      const dirPath = page.segs.length ? page.segs.join("/") + "/" : "";
      // A big menu gets its own searchable page (/<page>/menu/) and the page itself shows a teaser with a link to it.
      const menuSegs = [...page.segs, "menu"].join("/");
      const menuPage = wantsMenuPage(tpl.props.menu) && !seen.has(menuSegs);
      // Free extra pages (About, Contact...) belong to the home page of the site.
      const extras = page.segs.length === 0 ? (normalizePages(tpl.props.pages) ?? []).filter((x) => !seen.has(x.path) && x.path !== "menu") : [];
      let out = renderTemplate(tpl.props.templateKey, { ...tpl.props, siteName, orderUrl: `${origin}/api/orders/${slug}`, menuHref: menuPage ? `/${slug}/${dirPath}menu/` : undefined, pages: extras, pagesBase: `/${slug}/` });
      if (!out) return { error: "Unknown template." };
      out = wireForms(out, `${origin}/api/forms/${slug}`);
      total += Buffer.byteLength(out);
      files.push({ path: `sites/${slug}/${dirPath}index.html`, content: out });
      if (menuPage) {
        const mp = renderMenuPage(tpl.props, siteName, `/${slug}/${dirPath}`, `${origin}/api/orders/${slug}`);
        total += Buffer.byteLength(mp);
        files.push({ path: `sites/${slug}/${dirPath}menu/index.html`, content: mp });
      }
      for (const x of extras) {
        const doc = wireForms(renderExtraPage({ ...tpl.props, pages: extras }, x, siteName, `/${slug}/`), `${origin}/api/forms/${slug}`);
        total += Buffer.byteLength(doc);
        files.push({ path: `sites/${slug}/${x.path}/index.html`, content: doc });
      }
      continue;
    }
    const nav: NavItem[] = resolved.map((r) => ({
      title: r.title,
      href: href(r.segs),
      current: r === page,
    }));
    const body = prefixLinks(
      renderToStaticMarkup(<SiteDocument blocks={page.blocks} siteName={siteName} nav={nav} />),
      slug,
    );
    const rtl = isArabic(`${siteName} ${body.replace(/<[^>]*>/g, " ")}`);
    const title = page.segs.length ? `${page.title} · ${siteName}` : siteName;
    const desc = pageDescription(page.blocks) || pageDescription(resolved[0].blocks);
    const img = pageImage(page.blocks) || pageImage(resolved[0].blocks);
    const url = `${origin}${href(page.segs).replace(/^\//, `/${slug}/`)}`;
    const meta =
      `<link rel="canonical" href="${esc(url)}">` +
      (desc ? `<meta name="description" content="${esc(desc)}">` : "") +
      `<meta property="og:type" content="website"><meta property="og:site_name" content="${esc(siteName)}">` +
      `<meta property="og:title" content="${esc(title)}"><meta property="og:url" content="${esc(url)}">` +
      (desc ? `<meta property="og:description" content="${esc(desc)}">` : "") +
      (img ? `<meta property="og:image" content="${esc(img)}">` : "") +
      `<meta name="twitter:card" content="${img ? "summary_large_image" : "summary"}">`;
    const html =
      `<!doctype html><html lang="${rtl ? "ar" : "en"}"${rtl ? ' dir="rtl"' : ""}><head><meta charset="utf-8">` +
      `<meta name="viewport" content="width=device-width,initial-scale=1">` +
      `<title>${esc(title)}</title>` +
      meta +
      `<meta name="robots" content="index,follow">` +
      FONT_HEAD +
      `<link rel="stylesheet" href="/_site/site.css"></head><body>${body}</body></html>`;
    total += Buffer.byteLength(html);
    files.push({ path: `sites/${slug}/${page.segs.length ? page.segs.join("/") + "/" : ""}index.html`, content: html });
  }
  if (total > MAX_SITE_BYTES) return { error: "The site is too large to publish (over 1.5 MB of HTML)." };
  return { files };
}
