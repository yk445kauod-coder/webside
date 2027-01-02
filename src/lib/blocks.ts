// Headless page engine. A page is data (blocks + theme); ready-made HyperUI components render it.
// Webby and the owner change the data through a small set of operations, never the markup.
export type Library = Record<string, string>;
export interface Block { id: string; c: string; texts: Record<string, string>; images: Record<string, string>; links: Record<string, string> }
export interface Doc { title: string; accent: string; font: string; vocab: string; blocks: Block[] }

export const ACCENTS = ["indigo", "violet", "rose", "orange", "amber", "emerald", "teal", "sky", "stone", "red"];
export const FONTS = ["Cairo", "Tajawal", "IBM Plex Sans Arabic", "Almarai", "Readex Pro"];

export interface Slot { i: number; tag: string; text: string }
const TOKEN = /(<[^>]*>)/;

/** Visible text nodes of a component, with the tag that holds each one. */
export function textSlots(html: string): Slot[] {
  const out: Slot[] = [];
  let tag = "";
  let hidden = 0;
  let i = 0;
  html.split(TOKEN).forEach((part, k) => {
    if (k % 2) {
      const m = /^<(\/?)([a-z0-9]+)/i.exec(part);
      if (!m) return;
      const name = m[2].toLowerCase();
      if (name === "svg" || name === "style") hidden += m[1] ? -1 : part.endsWith("/>") ? 0 : 1;
      if (!m[1]) tag = name;
    } else if (!hidden && part.trim()) {
      out.push({ i: i++, tag, text: part.trim().replace(/\s+/g, " ") });
    }
  });
  return out;
}
export const imageSlots = (html: string) => [...html.matchAll(/<img[^>]*?\ssrc="([^"]*)"/g)].map((m) => m[1]);
export const linkSlots = (html: string) => [...html.matchAll(/<a[^>]*?\shref="([^"]*)"/g)].map((m) => m[1]);

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const safeUrl = (u: string) => /^(https:\/\/|tel:|mailto:|#)/i.test(u);

export function renderBlock(html: string, block: Block, accent: string): string {
  let i = 0;
  let hidden = 0;
  let out = html
    .split(TOKEN)
    .map((part, k) => {
      if (k % 2) {
        const m = /^<(\/?)(svg|style)\b/i.exec(part);
        if (m && !part.endsWith("/>")) hidden += m[1] ? -1 : 1;
        return part;
      }
      if (hidden || !part.trim()) return part;
      const value = block.texts[i++];
      return value === undefined ? part : esc(value);
    })
    .join("");
  let img = 0;
  out = out.replace(/(<img[^>]*?\ssrc=")([^"]*)(")/g, (_, a, src, b) => a + esc(block.images[img++] ?? src) + b);
  let link = 0;
  out = out.replace(/(<a[^>]*?\shref=")([^"]*)(")/g, (_, a, href, b) => a + esc(block.links[link++] ?? href) + b);
  return out.replace(/\b(indigo|blue|violet|purple|teal|rose)-(50|[1-9]00|950)\b/g, `${ACCENTS.includes(accent) ? accent : "indigo"}-$2`);
}

export function render(doc: Doc, lib: Library): string {
  const font = FONTS.includes(doc.font) ? doc.font : FONTS[0];
  const body = doc.blocks.map((b) => (lib[b.c] ? `<div id="${b.id}" class="wb-block">${renderBlock(lib[b.c], b, doc.accent)}</div>` : "")).join("\n");
  return `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(doc.title)}</title>
<link href="https://fonts.googleapis.com/css2?family=${font.replace(/ /g, "+")}:wght@400;500;700&display=swap" rel="stylesheet">
<script src="https://cdn.jsdelivr.net/npm/@tailwindcss/browser@4.1.13"></script>
<style>body{margin:0;font-family:'${font}',sans-serif}html{scroll-behavior:smooth}
@supports (animation-timeline:view()){.wb-block>*{animation:wb-in both;animation-timeline:view();animation-range:entry 0% entry 35%}}
@keyframes wb-in{from{opacity:0;transform:translateY(40px)}}
@media (prefers-reduced-motion:reduce){.wb-block>*{animation:none}}</style>
</head>
<body class="bg-white text-gray-900">
${body || '<p style="padding:3rem;text-align:center">ضيف أول قسم</p>'}
</body>
</html>`;
}

// ---------- Arabic starting content, so any component arrives readable ----------
export interface Vocab { name: string; headline: string; about: string; items: string[]; cta: string }
export const VOCABS: Record<string, Vocab> = {};
const NAV = ["الرئيسية", "من نحن", "خدماتنا", "المعرض", "تواصل معنا"];

export function fillArabic(html: string, v: Vocab): Record<string, string> {
  const n: Record<string, number> = {};
  const next = (key: string, list: string[]) => list[(n[key] = (n[key] ?? -1) + 1) % list.length];
  return Object.fromEntries(
    textSlots(html).map((s) => {
      let t = s.text;
      if (/[$£€]\s?\d|^\d+(\.\d+)?$/.test(t)) t = "السعر";
      else if (/^h[12]$/.test(s.tag)) t = next("h", [v.headline, v.name, "ليه تختارنا؟"]);
      else if (/^h[3-6]$|^dt$|^summary$|^strong$/.test(s.tag)) t = next("i", v.items);
      else if (s.tag === "a" || s.tag === "button") t = t.length > 14 ? v.cta : next("a", [...NAV, v.cta]);
      else if (t.length > 40) t = v.about;
      else if (/[a-z]/i.test(t)) t = next("s", [v.name, ...v.items]);
      return [s.i, t];
    }),
  );
}

let seq = 0;
export const newBlock = (c: string, lib: Library, v: Vocab): Block => ({ id: `b${Date.now().toString(36)}${(seq++).toString(36)}`, c, texts: fillArabic(lib[c], v), images: {}, links: {} });

// ---------- Operations ----------
export type Op = Record<string, unknown> & { op?: string };

export function applyOps(doc: Doc, ops: unknown, lib: Library, vocab: Vocab): { doc: Doc; applied: number } {
  let next: Doc = { ...doc, blocks: [...doc.blocks] };
  let applied = 0;
  for (const o of Array.isArray(ops) ? (ops.slice(0, 60) as Op[]) : []) {
    const at = next.blocks.findIndex((b) => b.id === o?.id);
    const value = typeof o?.value === "string" ? o.value.slice(0, 600) : "";
    const slot = Number.isInteger(o?.i) && (o.i as number) >= 0 ? String(o.i) : null;
    const pos = Number.isInteger(o?.at) ? Math.max(0, Math.min(o.at as number, next.blocks.length)) : next.blocks.length;
    if (o?.op === "add" && typeof o.c === "string" && Object.hasOwn(lib, o.c) && next.blocks.length < 30) {
      next.blocks.splice(pos, 0, newBlock(o.c, lib, vocab));
    } else if (o?.op === "remove" && at >= 0) {
      next.blocks.splice(at, 1);
    } else if (o?.op === "move" && at >= 0) {
      const [b] = next.blocks.splice(at, 1);
      next.blocks.splice(Math.min(pos, next.blocks.length), 0, b);
    } else if (o?.op === "text" && at >= 0 && slot && value) {
      next.blocks[at] = { ...next.blocks[at], texts: { ...next.blocks[at].texts, [slot]: value } };
    } else if ((o?.op === "image" || o?.op === "link") && at >= 0 && slot && safeUrl(value)) {
      const key = o.op === "image" ? "images" : "links";
      next.blocks[at] = { ...next.blocks[at], [key]: { ...next.blocks[at][key], [slot]: value } };
    } else if (o?.op === "theme" && (ACCENTS.includes(String(o.accent)) || FONTS.includes(String(o.font)))) {
      next = { ...next, accent: ACCENTS.includes(String(o.accent)) ? String(o.accent) : next.accent, font: FONTS.includes(String(o.font)) ? String(o.font) : next.font };
    } else if (o?.op === "title" && value) {
      next = { ...next, title: value.slice(0, 80) };
    } else continue;
    applied++;
  }
  return { doc: next, applied };
}

export function blocksPrompt(doc: Doc, lib: Library, request: string): string {
  const counts: Record<string, number> = {};
  for (const k of Object.keys(lib)) counts[k.split("/")[0]] = (counts[k.split("/")[0]] ?? 0) + 1;
  let page = doc.blocks
    .map((b, n) => {
      const texts = textSlots(lib[b.c] ?? "").map((s) => `${s.i}=${(b.texts[s.i] ?? s.text).slice(0, 80)}`);
      return `#${n} id=${b.id} component=${b.c}\n texts: ${texts.join(" | ")}\n images: ${imageSlots(lib[b.c] ?? "").length} links: ${linkSlots(lib[b.c] ?? "").length}`;
    })
    .join("\n");
  if (page.length > 40_000) page = page.slice(0, 40_000);
  return `Components (use "category/number", numbers start at 1): ${Object.entries(counts).map(([c, n]) => `${c} 1-${n}`).join(", ")}\nAccents: ${ACCENTS.join(", ")}\nFonts: ${FONTS.join(", ")}\nPage "${doc.title}" (accent ${doc.accent}, font ${doc.font}):\n${page || "(empty)"}\n\nRequest: ${request}`;
}

export function parseReply(reply: string): { say: string; ops: unknown[] } {
  try {
    const j = JSON.parse(reply.slice(reply.indexOf("{"), reply.lastIndexOf("}") + 1)) as { say?: unknown; ops?: unknown };
    return { say: typeof j.say === "string" ? j.say : "", ops: Array.isArray(j.ops) ? j.ops : [] };
  } catch {
    return { say: "", ops: [] };
  }
}
