import { FONTS, fontOk, menuCount, normalizeMenu, sanitizeCss, type TemplateMenu } from "./template-extras";
import { safeImageSrc } from "./safe-url";
import { changeSection, listSections, normalizeTheme, sampleMenuSection, themeVars } from "./template-sections";
import { ICON_IDS, resolveIcon } from "./icon-library";
import { moveKeyOk, normalizeMoves } from "./template-moves";
import { normalizePages } from "./template-pages";
import { listLinks, listSlots, MAX_BLOCKS, normalizeBlocks, normalizeLinks, prepareTemplate } from "./template-site";
import { TEMPLATE_HTML } from "./template-html";
import type { TemplateProps } from "./template-site";

export type TplOp =
  | { op: "text"; i: number; v: string }
  | { op: "font"; heading?: string; body?: string }
  | { op: "css"; css: string }
  | { op: "image"; i: number; url: string }
  | { op: "menu_add"; category?: string; name: string; price?: string; desc?: string }
  | { op: "menu_remove"; name: string }
  | { op: "theme"; vars: Record<string, string> }
  | { op: "move"; key: string; x: number; y: number }
  | { op: "move_reset" }
  | { op: "page_add"; title: string; body?: string; path?: string }
  | { op: "page_set"; path: string; title?: string; body?: string }
  | { op: "page_remove"; path: string }
  | { op: "section"; i: number; action: "hide" | "show" | "up" | "down" }
  | { op: "link"; from: string; to: string }
  | { op: "block_add"; body: string }
  | { op: "block_set"; n: number; body: string }
  | { op: "block_remove"; n: number };

const MAX_SNIPPETS = 450;

/** Prompt for the template agent: what it can do, the current text slots, fonts and menu. */
const sectionsOf = (key: string) => listSections(prepareTemplate(TEMPLATE_HTML[key] ?? ""));

/** Prompt for the template agent: the page map (sections, colours, fonts, menu) and every op it may use. */
export function templatePrompt(texts: string[], p: TemplateProps): string {
  const slots = texts
    .slice(0, MAX_SNIPPETS)
    .map((t, i) => `${i}|${(p.texts[i] ?? t).replace(/\s+/g, " ").slice(0, 110)}`)
    .join("\n");
  const hidden = new Set(p.sections?.hidden ?? []);
  const secs = sectionsOf(p.templateKey).map((s) => `${s.i}|${hidden.has(s.i) ? "[HIDDEN] " : ""}${s.label}`).join("\n");
  const cols = themeVars(p.templateKey).map((v) => `${v.name}=${p.theme?.[v.name] ?? v.value}`).join(", ");
  const imgs = listSlots(p.templateKey).images.slice(0, 40).map((u, i) => `${i}|${(p.images[i] ?? u).replace(/^https?:\/\/(www\.)?/, "").slice(0, 70)}`).join("\n");
  const links = listLinks(p.templateKey).map((h) => `${h}${p.links?.[h] ? " -> " + p.links[h] : ""}`).join("\n");
  const blocks = (p.blocks ?? []).map((b, n) => `${n}|${b.replace(/\s+/g, " ").slice(0, 60)}`).join("\n");
  return `You are the site manager of a ready-made website and you act for its owner. Be decisive: do what was asked with ops, never ask permission, never refuse a reasonable design/content change.
Reply ONLY with JSON: {"reply":"one or two short sentences in the owner's language saying what you changed","ops":[...]}.
Allowed ops:
{"op":"text","i":<slot>,"v":"new text"}  replace one text slot (use many ops to rewrite a whole section)
{"op":"theme","vars":{"--name":"#hex"}}  change the site's colours. Only these variables exist: ${cols || "none"}. To make a dark/light/other mood, change several together and keep text readable (strong contrast between text and background variables).
{"op":"section","i":<section>,"action":"hide|show|up|down"}  hide/show/move a page section
{"op":"move","key":"t<text slot>|i<image slot>","x":<px>,"y":<px>}  move one text or image from where it is NOW (absolute offset from its original place: +x right, +y down, e.g. "a bit up" = y:-20, "to the right" = x:60). Max ±600. Send x:0,y:0 to put it back. Use this when the owner asks to move/shift/nudge something; to move a whole section use "section".
{"op":"move_reset"}  put every moved element back
{"op":"page_add","title":"…","body":"…","path":"optional-latin-slug"}  add a free page (About, Contact, FAQ, Offers, Booking...), max 12 pages. Page body format, one item per line: "# Heading", "## Sub-heading", "- list item", "---", "![alt](https://image)", "[Button label](https://link or tel:+20…)", "? Question | Answer"; any other line is a paragraph. Write real, useful content in the owner's language.
{"op":"page_set","path":"<existing path>","title":"…","body":"…"}  edit an existing page (send the whole new body)
{"op":"page_remove","path":"<existing path>"}
{"op":"font","heading":"<font>","body":"<font>"}  fonts from: ${FONTS.map((f) => f.name).join(", ")}
{"op":"css","css":"<css rules>"}  extra CSS for anything else: shapes, radius (e.g. "button,.btn{border-radius:999px}"), shadows, spacing, sizes, borders, gradients, backgrounds, animations. Target sections with the tag#id.class shown in the Sections list. Replaces the previous custom CSS, so repeat the rules you want to keep. No @import, no scripts.
{"op":"image","i":<slot>,"url":"https://…"}  (or "icon:<id>" for a free open-source illustration/icon; ids: ${ICON_IDS.join(" ")})
{"op":"link","from":"<link exactly as listed under Links>","to":"tel:+20… | https://wa.me/20… | mailto:… | https://…"}  change where a template button/link goes (call, WhatsApp, booking, email)
{"op":"block_add","body":"…"}  add a brand-new content block (section) before the footer, max ${MAX_BLOCKS}, written in the same page-body format as pages (headings, lists, images, buttons, "? Q | A" FAQ, "@form Name, Phone, Message | Send" contact form). Use it to add anything the template lacks: offers, FAQ, gallery, contact form, team, pricing list, testimonials the owner gives you.
{"op":"block_set","n":<block>,"body":"…"} / {"op":"block_remove","n":<block>}  edit or delete an added block
{"op":"menu_add","category":"…","name":"…","price":"…","desc":"…"}  adds a menu item (max 40 per reply)
{"op":"menu_remove","name":"…"}
Rules: only use slot/section numbers listed below; keep the owner's language; never break the page. The site has its own menu section (items: ${menuCount(p.menu)}); when the owner has menu items and the template also shows a sample menu/products section, hide the template's sample one so the menu is not shown twice.
Current fonts: ${p.fonts?.heading ?? "template default"} / ${p.fonts?.body ?? "template default"}. Current custom CSS: ${(p.css ?? "").slice(0, 400) || "none"}.
Extra pages (path|title|start of body):\n${(p.pages ?? []).map((x) => `${x.path}|${x.title}|${x.body.replace(/\s+/g, " ").slice(0, 60)}`).join("\n") || "none yet"}
Images (number|current source; replace with the owner's URL or an icon id):\n${imgs || "none"}
Links (change with the link op):\n${links || "none"}
Added blocks (number|start):\n${blocks || "none"}
Sections (number|tag#id.class: heading):
${secs}
Text slots (number|current text):
${slots}`;
}

export function parseTplReply(raw: string): { reply: string; ops: TplOp[]; parsed: boolean } {
  const m = /\{[\s\S]*\}/.exec(raw.replace(/```(?:json)?/gi, ""));
  if (m) {
    // Models often leave trailing commas or smart quotes; fix those before giving up.
    const variants = [m[0], m[0].replace(/,\s*([}\]])/g, "$1").replace(/[\u201c\u201d]/g, '"')];
    for (const v of variants) {
      try {
        const j = JSON.parse(v) as { reply?: unknown; ops?: unknown };
        const ops = Array.isArray(j.ops) ? (j.ops as TplOp[]) : [];
        return { reply: typeof j.reply === "string" && j.reply ? j.reply : "تمام.", ops, parsed: true };
      } catch {
        /* try the next variant */
      }
    }
  }
  return { reply: raw.trim().slice(0, 400) || "مقدرتش أفهم الطلب، جرّب تصيغه تاني.", ops: [], parsed: false };
}

/** Why an op that changed nothing was refused, in words the model can act on. */
function whyRejected(o: TplOp, slotCount: number, imageCount: number, p: TemplateProps): string | null {
  const x = o as Record<string, unknown>;
  switch (o.op) {
    case "text":
      return !Number.isInteger(o.i) || o.i < 0 || o.i >= slotCount ? `text slot ${String(x.i)} does not exist (valid 0-${slotCount - 1})` : "text value is empty or not a string";
    case "image":
      return !Number.isInteger(o.i) || o.i < 0 || o.i >= imageCount ? `image slot ${String(x.i)} does not exist (valid 0-${imageCount - 1})` : "image url is not an allowed https image or icon id";
    case "font":
      return "font name is not in the allowed list";
    case "css":
      return "css was empty or unsafe";
    case "theme":
      return "theme variables are not valid colours for this template";
    case "section":
      return `section ${String(x.i)} / action ${String(x.action)} is not valid`;
    case "move":
      return `move key ${String(x.key)} is not a valid t<slot> or i<slot>, or x/y is not a number`;
    case "page_add":
      return "page was not added (limit of 12 pages, or missing title)";
    case "page_set":
    case "page_remove":
      return `no page with path ${String(x.path)} (existing: ${(p.pages ?? []).map((q) => q.path).join(", ") || "none"})`;
    case "menu_remove":
      return `no menu item named ${String(x.name)}`;
    case "menu_add":
      return "menu item needs a name";
    case "link":
      return "link: 'from' must be one of the listed links and 'to' a safe tel:/mailto:/https: target";
    case "block_add":
      return `block was not added (limit of ${MAX_BLOCKS}, or empty body)`;
    case "block_set":
    case "block_remove":
      return `no block number ${String(x.n)}`;
    case "move_reset":
      return null;
    default:
      return `unknown op ${JSON.stringify(x.op)}`;
  }
}

/** The assistant's own words can claim more than was done, so the reply is checked against what actually changed. */
export function honestReply(reply: string, requested: number, applied: number): string {
  if (requested === 0) return `${reply}\n\n(مفيش تغيير اتعمل في موقعك.)`.slice(0, 600);
  if (applied === 0) return `${reply}\n\n⚠️ مفيش حاجة اتغيّرت في موقعك. جرّب تكتب الطلب بشكل أوضح أو أدق.`.slice(0, 600);
  if (applied < requested) return `${reply}\n\n⚠️ اتطبّق ${applied} من ${requested} تعديل. الباقي مقدرتش أنفّذه.`.slice(0, 600);
  return reply;
}

/** Applies ops purely and defensively: anything unknown or malformed is skipped, never thrown. */
export function applyTplOps(p: TemplateProps, ops: TplOp[], slotCount: number, imageCount: number): { props: TemplateProps; applied: number; rejected: string[] } {
  let cur: TemplateProps = { ...p, texts: { ...p.texts }, images: { ...p.images } };
  let applied = 0;
  let adds = 0;
  const rejected: string[] = [];
  for (const [idx, o] of ops.slice(0, 80).entries()) {
    if (!o || typeof o !== "object") { rejected.push(`op ${idx} is not an object`); continue; }
    const startApplied = applied;
    if (o.op === "text" && Number.isInteger(o.i) && o.i >= 0 && o.i < slotCount && typeof o.v === "string" && o.v.trim()) {
      cur.texts[o.i] = o.v.slice(0, 2000);
      applied++;
    } else if (o.op === "font") {
      const f = { ...(cur.fonts ?? {}) };
      let ch = false;
      if (fontOk(o.heading)) { f.heading = o.heading; ch = true; }
      if (fontOk(o.body)) { f.body = o.body; ch = true; }
      if (ch) { cur = { ...cur, fonts: f }; applied++; }
    } else if (o.op === "css" && typeof o.css === "string") {
      const css = sanitizeCss(o.css);
      if (css || !o.css.trim()) { cur = { ...cur, css }; applied++; }
    } else if (o.op === "image" && Number.isInteger(o.i) && o.i >= 0 && o.i < imageCount && typeof o.url === "string") {
      const u = safeImageSrc(resolveIcon(o.url.trim()));
      if (u) { cur.images[o.i] = u; applied++; }
    } else if (o.op === "menu_add" && typeof o.name === "string" && o.name.trim() && adds < 40) {
      const menu: TemplateMenu = cur.menu ? structuredClone(cur.menu) : { title: "", currency: "", categories: [] };
      const cn = typeof o.category === "string" ? o.category.trim().slice(0, 80) : "";
      let cat = menu.categories.find((c) => c.name === cn);
      if (!cat) { cat = { name: cn, items: [] }; menu.categories.push(cat); }
      cat.items.push({ name: o.name.slice(0, 120), price: String(o.price ?? "").slice(0, 20), desc: String(o.desc ?? "").slice(0, 300), img: "", rec: false, off: false, ing: "" });
      const n = normalizeMenu(menu);
      if (n) {
        const first = !cur.menu;
        cur = { ...cur, menu: n };
        if (first) {
          const info = sectionsOf(cur.templateKey);
          const sample = sampleMenuSection(cur.templateKey, info);
          if (sample !== null) cur = { ...cur, sections: changeSection(cur.sections, info, sample, "hide") };
        }
        adds++;
        applied++;
      }
    } else if (o.op === "theme" && o.vars && typeof o.vars === "object") {
      const t = normalizeTheme(o.vars, cur.templateKey);
      if (t) { cur = { ...cur, theme: { ...(cur.theme ?? {}), ...t } }; applied++; }
    } else if (o.op === "section" && typeof o.action === "string") {
      const next = changeSection(cur.sections, sectionsOf(cur.templateKey), o.i, o.action);
      if (JSON.stringify(next) !== JSON.stringify(cur.sections)) { cur = { ...cur, sections: next }; applied++; }
    } else if (o.op === "move" && typeof o.key === "string" && moveKeyOk(o.key, slotCount, imageCount) && Number.isFinite(o.x) && Number.isFinite(o.y)) {
      const next = normalizeMoves({ ...(cur.moves ?? {}), [o.key]: { x: o.x, y: o.y } });
      cur = { ...cur, moves: next };
      applied++;
    } else if (o.op === "move_reset" && cur.moves) {
      cur = { ...cur, moves: undefined };
      applied++;
    } else if (o.op === "page_add" && typeof o.title === "string") {
      const next = normalizePages([...(cur.pages ?? []), { title: o.title, body: typeof o.body === "string" ? o.body : "", path: typeof o.path === "string" ? o.path : "" }]);
      if (next && next.length > (cur.pages?.length ?? 0)) { cur = { ...cur, pages: next }; applied++; }
    } else if (o.op === "page_set" && typeof o.path === "string" && cur.pages?.some((x) => x.path === o.path)) {
      const next = normalizePages(cur.pages.map((x) => (x.path === o.path ? { ...x, title: typeof o.title === "string" && o.title.trim() ? o.title : x.title, body: typeof o.body === "string" ? o.body : x.body } : x)));
      if (next) { cur = { ...cur, pages: next }; applied++; }
    } else if (o.op === "page_remove" && typeof o.path === "string" && cur.pages?.some((x) => x.path === o.path)) {
      cur = { ...cur, pages: normalizePages(cur.pages.filter((x) => x.path !== o.path)) };
      applied++;
    } else if (o.op === "link" && typeof o.from === "string" && typeof o.to === "string" && listLinks(cur.templateKey).includes(o.from)) {
      const next = normalizeLinks({ ...(cur.links ?? {}), [o.from]: o.to });
      if (next && next[o.from]) { cur = { ...cur, links: next }; applied++; }
    } else if (o.op === "block_add" && typeof o.body === "string" && o.body.trim() && (cur.blocks?.length ?? 0) < MAX_BLOCKS) {
      cur = { ...cur, blocks: normalizeBlocks([...(cur.blocks ?? []), o.body]) };
      applied++;
    } else if (o.op === "block_set" && Number.isInteger(o.n) && cur.blocks?.[o.n] !== undefined && typeof o.body === "string" && o.body.trim()) {
      cur = { ...cur, blocks: normalizeBlocks(cur.blocks.map((b, n) => (n === o.n ? (o.body as string) : b))) };
      applied++;
    } else if (o.op === "block_remove" && Number.isInteger(o.n) && cur.blocks?.[o.n] !== undefined) {
      cur = { ...cur, blocks: normalizeBlocks(cur.blocks.filter((_, n) => n !== o.n)) };
      applied++;
    } else if (o.op === "menu_remove" && cur.menu && typeof o.name === "string") {
      const nm = o.name.trim();
      const menu = structuredClone(cur.menu);
      let hit = false;
      for (const c of menu.categories) {
        const before = c.items.length;
        c.items = c.items.filter((i) => i.name !== nm);
        if (c.items.length !== before) hit = true;
      }
      if (hit) { cur = { ...cur, menu: normalizeMenu(menu) }; applied++; }
    }
    if (applied === startApplied) {
      const why = whyRejected(o, slotCount, imageCount, cur);
      if (why) rejected.push(`op ${idx} (${String((o as { op?: unknown }).op)}): ${why}`);
    }
  }
  return { props: cur, applied, rejected: rejected.slice(0, 8) };
}

/** System prompt for the tool-calling agent: the same page map as templatePrompt, minus the JSON protocol (tools carry that). */
export function agentSystem(texts: string[], p: TemplateProps): string {
  const full = templatePrompt(texts, p);
  const i = full.indexOf("\nRules:");
  const cols = themeVars(p.templateKey).map((v) => `${v.name}=${p.theme?.[v.name] ?? v.value}`).join(", ");
  return `You are the site manager of a ready-made website and you act for its owner. Be decisive: do what was asked by calling tools, never ask permission, never refuse a reasonable design or content change. You may call several tools in one step.
After the tools ran you get each result back: if a call was refused, fix it with valid numbers and call again. When everything is done, answer with one or two short sentences in the owner's language saying what you changed. If the request is only a question, answer without tools.
Colour variables you may change with the theme tool: ${cols || "none"}. Fonts allowed: ${FONTS.map((f) => f.name).join(", ")}. Icon ids for image slots (as icon:<id>): ${ICON_IDS.join(" ")}. Added blocks are limited to ${MAX_BLOCKS}.${i >= 0 ? full.slice(i) : ""}`;
}
