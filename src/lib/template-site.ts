import { TEMPLATE_HTML } from "./template-html";
import { safeHref, safeImageSrc } from "./safe-url";
import { applySections, listSections, normalizeSections, normalizeTheme, themeStyle, themeVars, type TemplateSections, type TemplateTheme } from "./template-sections";
import { movesStyle, normalizeMoves, type MoveMap } from "./template-moves";
import { bodyHtml, normalizePages, pageDoc, pagesNavHtml, type ExtraPage } from "./template-pages";
import { exampleBrand, FAKE_REVIEWS, scriptTexts, scrubAttrs, bizMeta, scrubMeta, scrubScripts, scrubTexts, type SlotKind, type TemplateBiz } from "./template-scrub";
import { MENU_PAGE_MIN, menuCount, menuHtml, menuPageHtml, menuTeaserHtml, normalizeFonts, normalizeMenu, sanitizeCss, styleTags, type TemplateFonts, type TemplateMenu } from "./template-extras";

/** Page-block type that holds a whole ready-made template. */
export const TEMPLATE_SITE = "TemplateSite";

export const TEMPLATE_CATALOG = [
  { key: "restaurant", name: "Restaurant", nameAr: "مطعم" },
  { key: "cafe", name: "Café", nameAr: "كافيه" },
  { key: "bakery", name: "Bakery", nameAr: "مخبز" },
  { key: "salon", name: "Salon", nameAr: "صالون" },
  { key: "clinic", name: "Clinic", nameAr: "عيادة" },
  { key: "gym", name: "Gym", nameAr: "جيم" },
  { key: "shop", name: "Shop", nameAr: "متجر" },
  { key: "portfolio", name: "Portfolio", nameAr: "أعمال شخصية" },
  { key: "agency", name: "Agency", nameAr: "وكالة" },
  { key: "jewellery", name: "Jewellery", nameAr: "مجوهرات" },
  { key: "dental", name: "Dental clinic", nameAr: "أسنان" },
  { key: "law", name: "Law firm", nameAr: "محاماة" },
  { key: "realestate", name: "Real estate", nameAr: "عقارات" },
  { key: "hotel", name: "Hotel", nameAr: "فندق" },
  { key: "school", name: "School", nameAr: "مدرسة" },
  { key: "wedding", name: "Wedding", nameAr: "فرح" },
  { key: "autorepair", name: "Auto repair", nameAr: "ورشة سيارات" },
  { key: "cleaning", name: "Cleaning", nameAr: "تنظيف" },
  { key: "photographer", name: "Photographer", nameAr: "مصور" },
  { key: "travel", name: "Travel agency", nameAr: "سياحة" },
  { key: "saas", name: "Relay SaaS", nameAr: "ساس (منتج برمجي)" },
  { key: "aichat", name: "Mira AI", nameAr: "شات بوت ذكاء اصطناعي" },
  { key: "startup", name: "Startup", nameAr: "شركة ناشئة" },
  { key: "consulting", name: "Consulting", nameAr: "استشارات" },
  { key: "yoga", name: "Yoga studio", nameAr: "يوجا" },
  { key: "pizza", name: "Pizza delivery", nameAr: "بيتزا وتوصيل" },
  { key: "interior", name: "Interior design", nameAr: "ديكور داخلي" },
  { key: "architect", name: "Architect", nameAr: "مهندس معماري" },
  { key: "developer", name: "Developer", nameAr: "مطوّر برمجيات" },
  { key: "carrental", name: "Car rental", nameAr: "تأجير سيارات" },
  { key: "electronics", name: "Electronics store", nameAr: "متجر إلكترونيات" },
  { key: "elearning", name: "E-learning", nameAr: "تعليم أونلاين" },
  { key: "charity", name: "Charity", nameAr: "جمعية خيرية" },
  { key: "band", name: "Band", nameAr: "فرقة موسيقية" },
  { key: "launch", name: "Product launch", nameAr: "إطلاق منتج" },
  { key: "security", name: "Cyber security", nameAr: "أمن سيبراني" },
] as const;

export const isTemplateKey = (v: unknown): v is string =>
  typeof v === "string" && Object.prototype.hasOwnProperty.call(TEMPLATE_HTML, v);

export interface TemplateProps {
  id: string;
  templateKey: string;
  /** Replacement text per text-slot index. Slots not listed keep the template's own text. */
  texts: Record<string, string>;
  /** Replacement URL per image-slot index. */
  images: Record<string, string>;
  dir: "ltr" | "rtl";
  /** Google fonts chosen by the owner (curated list only). */
  fonts?: TemplateFonts;
  /** Extra owner/AI CSS, sanitised. */
  css?: string;
  /** Data-driven menu/catalogue section added to the page. */
  menu?: TemplateMenu;
  /** Hidden/reordered page sections. */
  sections?: TemplateSections;
  /** Colour overrides for the template's own colour variables. */
  theme?: TemplateTheme;
  /** Extra free pages (About, Contact, FAQ...). */
  pages?: ExtraPage[];
  /** Elements the owner moved away from the template's own position. */
  moves?: MoveMap;
  /** Link targets changed by the owner/AI: original href -> new href (phone, WhatsApp, booking...). */
  links?: Record<string, string>;
  /** Extra content blocks the owner/AI added to the page (page-body syntax), shown before the footer. */
  blocks?: string[];
  /** What the owner told us about the business: feeds the page description and local-business structured data. */
  biz?: TemplateBiz;
}

export function normalizeBiz(v: unknown): TemplateBiz | undefined {
  if (!v || typeof v !== "object") return undefined;
  const r = v as Record<string, unknown>;
  const f = (x: unknown, n: number) => (typeof x === "string" ? x.replace(/\s+/g, " ").trim().slice(0, n) : "");
  const out: TemplateBiz = {};
  const about = f(r.about, 300);
  const phone = f(r.phone, 30);
  const address = f(r.address, 160);
  if (about) out.about = about;
  if (phone) out.phone = phone;
  if (address) out.address = address;
  return Object.keys(out).length ? out : undefined;
}

export const MAX_BLOCKS = 8;

export function normalizeLinks(v: unknown): Record<string, string> | undefined {
  if (!v || typeof v !== "object") return undefined;
  const o: Record<string, string> = {};
  for (const [k, x] of Object.entries(v as Record<string, unknown>).slice(0, 60)) {
    if (typeof x !== "string" || !k || k.length > 300) continue;
    const h = safeHref(x.trim());
    if (h && h !== "#") o[k] = h;
  }
  return Object.keys(o).length ? o : undefined;
}

export function normalizeBlocks(v: unknown): string[] | undefined {
  if (!Array.isArray(v)) return undefined;
  const b = v.filter((x): x is string => typeof x === "string" && x.trim().length > 0).map((x) => x.slice(0, 4000)).slice(0, MAX_BLOCKS);
  return b.length ? b : undefined;
}

/** The template's own link targets (tel:, mailto:, WhatsApp, external), in first-seen order. */
export function listLinks(key: string): string[] {
  const out: string[] = [];
  for (const m of prepareTemplate(TEMPLATE_HTML[key] ?? "").matchAll(/<a\b[^>]*?\bhref="([^"#][^"]*)"/gi)) {
    const h = m[1].replace(/&amp;/g, "&");
    if (/^(tel:|mailto:|https?:|sms:)/i.test(h) && !out.includes(h)) out.push(h);
  }
  return out.slice(0, 40);
}

const BLOCK_CSS = `<style id="ws-blk-css">.ws-blk{padding:56px 20px}.ws-blk-in{max-width:820px;margin:0 auto;line-height:1.7}.ws-blk-in h2{font-size:clamp(28px,5vw,44px);line-height:1.15;margin:0 0 14px}.ws-blk-in h3{font-size:clamp(20px,3.5vw,28px);margin:24px 0 8px}.ws-blk-in p{margin:0 0 14px}.ws-blk-in ul{padding-inline-start:22px;margin:0 0 14px}.ws-blk-in img{max-width:100%;height:auto;border-radius:14px;display:block;margin:12px 0}.ws-blk-in hr{border:0;border-top:1px solid currentColor;opacity:.2;margin:22px 0}.ws-blk-in details{border-bottom:1px solid #8884;padding:12px 0}.ws-blk-in summary{cursor:pointer;font-weight:700;min-height:28px}.ws-blk-in .gal{display:grid;grid-template-columns:repeat(2,1fr);gap:10px}.ws-blk-in .gal img{margin:0;aspect-ratio:1;object-fit:cover;width:100%}.ws-blk-in .frm{display:grid;gap:10px;max-width:520px}.ws-blk-in .frm input,.ws-blk-in .frm textarea{font:inherit;padding:12px 14px;border:1px solid #8886;border-radius:12px;background:#fff;color:#111;min-height:44px}.ws-blk-in .frm textarea{min-height:110px}.ws-blk-in a.btn,.ws-blk-in .btn{display:inline-flex;align-items:center;justify-content:center;min-height:44px;margin:4px 6px 4px 0}</style>`;

// Tokens: comments, whole <script>/<style> elements, tags, and text. Text and image URLs are the
// "slots" a customer can change; everything else (markup, CSS, scripts, fonts) stays byte-for-byte.
const TOKEN = /<!--[\s\S]*?-->|<(script|style)\b[\s\S]*?<\/\1\s*>|<[^>]+>|[^<]+/gi;
const CSS_URL = /(url\(\s*['"]?)(https?:\/\/[^'")\s]+)(['"]?\s*\))/gi;
const IMG_SRC = /(\bsrc\s*=\s*")([^"]*)(")/i;
const HAS_WORD = /[A-Za-z0-9À-ɏ؀-ۿ]/;

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const escAttr = (s: string) => esc(s).replace(/"/g, "&quot;");
const cssSafe = (s: string) => s.replace(/['"()\s\\]/g, "");

interface Opts {
  texts?: Record<string, string>;
  images?: Record<string, string>;
  edit?: boolean;
  moves?: MoveMap;
}

function walk(source: string, o: Opts) {
  const texts: string[] = [];
  const kinds: SlotKind[] = [];
  const images: string[] = [];
  let prev = "";
  const open = { h: 0, b: 0, a: 0 };

  const swapImage = (url: string, i: number, inAttr: boolean) => {
    const v = o.images?.[i];
    const safe = v ? safeImageSrc(v) : "";
    if (!safe) return url;
    return inAttr ? escAttr(safe) : cssSafe(safe);
  };

  const out = source.replace(TOKEN, (tok: string, el?: string) => {
    if (tok.startsWith("<!--")) return tok;
    if (el) {
      if (el.toLowerCase() !== "style") return tok;
      return tok.replace(CSS_URL, (_m: string, a: string, u: string, b: string) => a + swapImage(u, images.push(u) - 1, false) + b);
    }
    if (tok.charAt(0) === "<") {
      prev = tok;
      const tg = /^<(\/?)(h[1-6]|button|a)\b/i.exec(tok);
      if (tg) {
        const k = tg[2].toLowerCase().startsWith("h") ? "h" : tg[2].toLowerCase() === "button" ? "b" : "a";
        open[k] = Math.max(0, open[k] + (tg[1] ? -1 : /\/>$/.test(tok) ? 0 : 1));
      }
      let t = tok;
      if (/^<img\b/i.test(t)) {
        let first = -1;
        t = t.replace(IMG_SRC, (_m: string, a: string, u: string, b: string) => {
          first = images.push(u) - 1;
          return a + swapImage(u, first, true) + b;
        });
        if (first >= 0) {
          const mv = o.moves?.[`i${first}`] ? ` data-ws-m="i${first}"` : "";
          if (o.edit) t = t.replace(/^<img\b/i, `<img data-ws-i="${first}"${mv}`);
          else if (mv) t = t.replace(/^<img\b/i, `<img${mv}`);
        }
      }
      return t.replace(CSS_URL, (_m: string, a: string, u: string, b: string) => a + swapImage(u, images.push(u) - 1, true) + b);
    }
    const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(tok) as RegExpExecArray;
    const core = m[2];
    if (!HAS_WORD.test(core)) return tok;
    const i = texts.push(core) - 1;
    kinds.push(open.h > 0 ? "h" : open.b > 0 ? "b" : open.a > 0 ? "a" : "t");
    const v = o.texts?.[i];
    const body = v === undefined ? core : esc(v);
    const mv = o.moves?.[`t${i}`] ? ` data-ws-m="t${i}"` : "";
    if ((o.edit || mv) && !/^<(title|textarea|option)\b/i.test(prev)) return `${m[1]}<span${o.edit ? ` data-ws-t="${i}"` : ""}${mv}>${body}</span>${m[3]}`;
    return m[1] + body + m[3];
  });
  return { out, texts, images, kinds };
}

/** Strips the template author's promo bar so a customer's site carries only their own content. Runs before slotting, so slot numbers stay stable. */
export function prepareTemplate(src: string): string {
  return src.replace(/<div id="template-bar"[^>]*>[\s\S]*?<\/div>\s*/i, "");
}

/** The template's own text snippets and image URLs, in slot order. */
export function listSlots(key: string): { texts: string[]; images: string[]; kinds: SlotKind[] } {
  const src = TEMPLATE_HTML[key];
  if (!src) return { texts: [], images: [], kinds: [] };
  const prepared = prepareTemplate(src);
  const { texts, images, kinds } = walk(prepared, {});
  const fromScripts = scriptTexts(prepared);
  return { texts: [...texts, ...fromScripts], images, kinds: [...kinds, ...fromScripts.map((): SlotKind => "t")] };
}

/** Every page, on every device: no sideways scroll (RTL skip-links and off-canvas drawers used to widen it to ~1360px), media never wider than the screen. */
const BASE_CSS = `<style id="ws-base">html{overflow-x:hidden;-webkit-text-size-adjust:100%;text-size-adjust:100%}body{overflow-x:clip;max-width:100vw}img,video,iframe,canvas,svg{max-width:100%}img,video{height:auto}table{max-width:100%}.skip:not(:focus){left:0!important;right:auto!important;width:1px!important;height:1px!important;overflow:hidden!important;clip-path:inset(50%)}pre,code{overflow-wrap:anywhere}</style>`;

const EDIT_SCRIPT = `(function(){
var P=function(m){m.ws=1;parent.postMessage(m,'*')};
var M=window.__wsMoves||{},mode=false;
document.addEventListener('click',function(e){
if(mode){e.preventDefault();return}
var a=e.target.closest&&e.target.closest('a[href]');if(a)e.preventDefault();
var im=e.target.closest&&e.target.closest('img[data-ws-i]');if(im){e.preventDefault();P({t:'img',id:+im.getAttribute('data-ws-i')})}
},true);
function keyOf(el){var t=el.getAttribute('data-ws-t');return t!==null?'t'+t:'i'+el.getAttribute('data-ws-i')}
function put(el,k){var o=M[k]||{x:0,y:0};el.setAttribute('data-ws-m',k);el.style.display='inline-block';el.style.transform='translate('+o.x+'px,'+o.y+'px)'}
function drag(el){
var k=keyOf(el),sx,sy,bx,by,on=false;
el.addEventListener('pointerdown',function(e){if(!mode)return;e.preventDefault();on=true;sx=e.clientX;sy=e.clientY;var o=M[k]||{x:0,y:0};bx=o.x;by=o.y;el.setPointerCapture(e.pointerId)});
el.addEventListener('pointermove',function(e){if(!on)return;M[k]={x:Math.max(-600,Math.min(600,Math.round(bx+e.clientX-sx))),y:Math.max(-600,Math.min(600,Math.round(by+e.clientY-sy)))};put(el,k)});
function end(){if(!on)return;on=false;var o=M[k]||{x:0,y:0};P({t:'move',key:k,x:o.x,y:o.y})}
el.addEventListener('pointerup',end);el.addEventListener('pointercancel',end)}
function init(){document.querySelectorAll('[data-ws-t]').forEach(function(s){
s.setAttribute('contenteditable','true');s.setAttribute('spellcheck','false');
s.addEventListener('input',function(){P({t:'text',id:+s.getAttribute('data-ws-t'),v:s.textContent})});
s.addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();s.blur()}});
s.addEventListener('paste',function(e){e.preventDefault();var t=(e.clipboardData||window.clipboardData).getData('text');document.execCommand('insertText',false,t)});
});document.querySelectorAll('[data-ws-t],img[data-ws-i]').forEach(drag)}
window.addEventListener('message',function(e){var d=e.data;if(!d||d.ws!==2)return;
mode=!!d.move;document.documentElement.classList.toggle('ws-move',mode);
document.querySelectorAll('[data-ws-t]').forEach(function(s){s.setAttribute('contenteditable',mode?'false':'true')})});
var st=document.createElement('style');
st.textContent='[data-ws-t]{outline:1px dashed transparent;outline-offset:2px;cursor:text;transition:outline-color .15s}[data-ws-t]:hover{outline-color:rgba(253,107,71,.9)}[data-ws-t]:focus{outline:2px solid #FD6B47;background:rgba(253,107,71,.08)}img[data-ws-i]{cursor:pointer}img[data-ws-i]:hover{outline:3px solid #FD6B47}.ws-move [data-ws-t],.ws-move img[data-ws-i]{cursor:grab;touch-action:none;user-select:none;-webkit-user-select:none;outline:1px dashed rgba(253,107,71,.8)}';
document.head.appendChild(st);
if(document.readyState!=='loading')init();else document.addEventListener('DOMContentLoaded',init);
})();`;

/**
 * The template's own HTML with the customer's text and images swapped in.
 * With no overrides the result is identical to the original file.
 * `edit` wraps each text in a click-to-edit span and adds the editor script (editor/preview only, never published).
 */
const SCRIPT_TAG = /(<script\b(?![^>]*(?:ld\+json|src=))[^>]*>)([\s\S]*?)(<\/script>)/gi;
/** Elements every template fills with invented content: opening hours, open-now status, diet tags/filters, example testimonials. */
const EXAMPLE_HIDE = "#hrs,#open,#now,#nowd,#dot,.hrs,.diet,.tg,.rv,#reviews,#testimonials,.reviews,.testimonials,.testimonial";

export function renderTemplate(
  key: string,
  p: { texts?: Record<string, string>; images?: Record<string, string>; dir?: "ltr" | "rtl"; siteName?: string; fonts?: TemplateFonts; css?: string; menu?: TemplateMenu; sections?: TemplateSections; theme?: TemplateTheme; menuHref?: string; orderUrl?: string; pages?: ExtraPage[]; pagesBase?: string; moves?: MoveMap; links?: Record<string, string>; blocks?: string[]; biz?: TemplateBiz } = {},
  edit = false,
): string {
  const src = TEMPLATE_HTML[key];
  if (!src) return "";
  const prepared = prepareTemplate(src);
  // On a customer's site no text of the template's example business survives: whatever the owner or the AI has not written shows a placeholder.
  const w0 = p.siteName ? walk(prepared, {}) : null;
  const texts = w0 ? scrubTexts(w0.texts, p.texts, exampleBrand(src), p.siteName as string, p.dir !== "ltr", w0.kinds) : p.texts;
  let { out } = walk(prepared, { texts, images: p.images, edit, moves: normalizeMoves(p.moves) });
  // Search/social metadata, structured data and promo links name the site after the customer, never the template author.
  if (p.siteName) {
    out = scrubAttrs(scrubScripts(scrubMeta(out, p.siteName), p.dir !== "ltr", p.texts, w0 ? w0.texts.length : 0), p.dir !== "ltr");
    out = bizMeta(out, normalizeBiz(p.biz), p.siteName, key, p.dir !== "ltr");
    // Template author and photo credits are not part of a customer's site.
    out = out
      .replace(/Photos:\s*<a\b[^>]*>\s*Unsplash\s*<\/a>(?:\s|&nbsp;)*[|·•]?(?:\s|&nbsp;)*Free template from\s*<a\b[^>]*>[^<]*<\/a>/gi, "")
      .replace(/<a\b[^>]*>\s*(?:Photos:\s*)?(?:Unsplash|Free HTML Templates)\s*<\/a>(?:\s|&nbsp;)*(?:[|·•](?:\s|&nbsp;)*)?/gi, "")
      .replace(/(?:Photos:|Free template from|Template from|[A-Za-z]*late from)\s*(?:[|·•-]\s*)*(?=<\/|\s*$)/g, "")
      .replace(/(?:\s|&nbsp;)*[|·•](?:\s|&nbsp;)*(?=<\/)/g, "")
      .replace(/(?:\s|&nbsp;)*[|·•]?(?:\s|&nbsp;)*Photos:\s*(?:اكتب نصك هنا|Write your text here)\s*(?=<\/)/g, "")
      .replace(/<(span|p)>\s*Photos:\s*(?:اكتب نصك هنا|Write your text here)?\s*<\/\1>/g, "")
      .replace(/<p>\s*<\/p>/g, "");
    // Product configurators print "$<span>4.20</span>": the symbol is loose text, so blank the amount here too.
    out = out.replace(/[$€£]\s*(<span\b[^>]*>)\s*\d[\d.,]*\s*(<\/span>)/g, "$1—$2");
    // Prices a script prints ("£${m[3]}") use the example business's currency: show the customer's (EGP in Arabic sites, EGP code otherwise).
    const cur = p.dir !== "ltr" ? "ج.م " : "EGP ";
    out = out.replace(SCRIPT_TAG, (m, a: string, code: string, z: string) => a + code.replace(/[$€£](?=\$\{)/g, cur) + z);
    // The example business's opening hours, "open now" line, diet badges and booking-slot data are invented: hidden until the owner adds their own.
    out = out.replace(/<\/head>/i, () => `<style id="ws-noexample">${EXAMPLE_HIDE}{display:none!important}</style></head>`);
    // The example brand can also sit in attributes (alt, aria-label), which are not text slots.
    const brand = exampleBrand(src);
    if (brand) out = out.split(brand).join(escAttr(p.siteName.trim().slice(0, 80))).split(brand.replace(/&/g, "&amp;")).join(escAttr(p.siteName.trim().slice(0, 80)));
  }
  const lk = normalizeLinks(p.links);
  if (lk) for (const [from, to] of Object.entries(lk)) out = out.split(`href="${from}"`).join(`href="${escAttr(to)}"`).split(`href="${from.replace(/&/g, "&amp;")}"`).join(`href="${escAttr(to)}"`);
  out = applySections(out, p.sections);
  if (p.dir === "rtl") out = out.replace(/<html\b[^>]*>/i, '<html lang="ar" dir="rtl">');
  const hideRev = p.siteName && FAKE_REVIEWS[key] ? `<style id="ws-norev">${FAKE_REVIEWS[key]}{display:none!important}</style>` : "";
  const head = hideRev + BASE_CSS + themeStyle(normalizeTheme(p.theme, key)) + styleTags(normalizeFonts(p.fonts), sanitizeCss(p.css), key) + movesStyle(normalizeMoves(p.moves));
  if (head) out = /<\/head>/i.test(out) ? out.replace(/<\/head>/i, () => head + "</head>") : head + out;
  const blocks = normalizeBlocks(p.blocks);
  if (blocks) {
    const html = BLOCK_CSS + blocks.map((b, n) => `<section class="ws-blk" id="ws-blk-${n + 1}"><div class="ws-blk-in">${bodyHtml(b)}</div></section>`).join("");
    out = /<footer\b/i.test(out) ? out.replace(/<footer\b/i, (m) => html + m) : /<\/body>/i.test(out) ? out.replace(/<\/body>/i, () => html + "</body>") : out + html;
  }
  const menu = normalizeMenu(p.menu);
  if (menu) {
    const d = p.dir === "rtl" ? "rtl" : "ltr";
    const sec = p.menuHref && menuCount(menu) >= MENU_PAGE_MIN ? menuTeaserHtml(menu, d, p.menuHref) : menuHtml(menu, d, p.orderUrl);
    if (sec) out = /<footer\b/i.test(out) ? out.replace(/<footer\b/i, (m) => sec + m) : /<\/body>/i.test(out) ? out.replace(/<\/body>/i, () => sec + "</body>") : out + sec;
  }
  const extra = normalizePages(p.pages);
  if (extra && p.pagesBase) {
    const base = p.pagesBase;
    const nav = pagesNavHtml(extra, (x) => `${base}${x.path}/`, p.dir === "rtl" ? "rtl" : "ltr");
    if (nav) out = /<footer\b/i.test(out) ? out.replace(/<footer\b/i, (m) => nav + m) : /<\/body>/i.test(out) ? out.replace(/<\/body>/i, () => nav + "</body>") : out + nav;
  }
  if (edit) {
    const tag = `<script>window.__wsMoves=${JSON.stringify(normalizeMoves(p.moves) ?? {})};${EDIT_SCRIPT}</script>`;
    out = /<\/body>/i.test(out) ? out.replace(/<\/body>/i, () => tag + "</body>") : out + tag;
  }
  return out;
}

const record = (v: unknown): Record<string, string> => {
  const o: Record<string, string> = {};
  if (v && typeof v === "object") {
    for (const [k, x] of Object.entries(v as Record<string, unknown>)) {
      if (/^\d{1,4}$/.test(k) && typeof x === "string") o[k] = x;
    }
  }
  return o;
};

/** The page's template block, normalised, or null when the page is an ordinary Puck page. */
export function getTemplateBlock(blocks: unknown): { props: TemplateProps } | null {
  if (!Array.isArray(blocks)) return null;
  for (const b of blocks) {
    if (!b || typeof b !== "object") continue;
    const it = b as { type?: unknown; props?: unknown };
    if (it.type !== TEMPLATE_SITE || !it.props || typeof it.props !== "object") continue;
    const p = it.props as Record<string, unknown>;
    if (!isTemplateKey(p.templateKey)) return null;
    return {
      props: {
        id: typeof p.id === "string" && p.id ? p.id : "tpl",
        templateKey: p.templateKey,
        texts: record(p.texts),
        images: record(p.images),
        dir: p.dir === "rtl" ? "rtl" : "ltr",
        fonts: normalizeFonts(p.fonts),
        css: sanitizeCss(p.css),
        menu: normalizeMenu(p.menu),
        sections: normalizeSections(p.sections, listSections(prepareTemplate(TEMPLATE_HTML[p.templateKey])).length),
        theme: normalizeTheme(p.theme, p.templateKey),
        pages: normalizePages(p.pages),
        moves: normalizeMoves(p.moves),
        links: normalizeLinks(p.links),
        blocks: normalizeBlocks(p.blocks),
        biz: normalizeBiz(p.biz),
      },
    };
  }
  return null;
}

export function makeTemplateBlock(
  templateKey: string,
  texts: Record<string, string>,
  images: Record<string, string>,
  dir: "ltr" | "rtl",
  extra: { fonts?: TemplateFonts; css?: string; menu?: TemplateMenu; sections?: TemplateSections; theme?: TemplateTheme; pages?: ExtraPage[]; moves?: MoveMap; links?: Record<string, string>; blocks?: string[]; biz?: TemplateBiz } = {},
) {
  return { type: TEMPLATE_SITE, props: { id: `tpl-${Math.random().toString(36).slice(2, 9)}`, templateKey, texts, images, dir, ...extra } };
}

/** Whether a published site should get its own full menu page (big menus). */
export const wantsMenuPage = (menu: TemplateMenu | undefined) => !!normalizeMenu(menu) && menuCount(normalizeMenu(menu)) >= MENU_PAGE_MIN;

/** The standalone searchable menu page for a template site, in the site's own fonts, colours and CSS. */
export function renderMenuPage(p: TemplateProps, siteName: string, backHref: string, orderUrl?: string): string {
  const menu = normalizeMenu(p.menu);
  if (!menu) return "";
  const head = BASE_CSS + themeStyle(normalizeTheme(p.theme, p.templateKey));
  return menuPageHtml(menu, { dir: p.dir === "rtl" ? "rtl" : "ltr", siteName, fonts: p.fonts, css: p.css, head, backHref, orderUrl });
}

const ACCENT_VAR = /(accent|brand|primary|^--(br|c1|gold|rose|ink2?|a)$)/i;

/** One extra page as a full HTML document, in the site's own fonts, colours and CSS. */
export function renderExtraPage(p: TemplateProps, page: ExtraPage, siteName: string, base: string): string {
  const pages = normalizePages(p.pages) ?? [];
  const theme = normalizeTheme(p.theme, p.templateKey) ?? {};
  const vars = themeVars(p.templateKey);
  const pick = vars.find((v) => ACCENT_VAR.test(v.name));
  const accent = (pick && (theme[pick.name] ?? pick.value)) || "#FD6B47";
  return pageDoc(page, {
    dir: p.dir === "rtl" ? "rtl" : "ltr",
    siteName,
    head: BASE_CSS + themeStyle(theme),
    fonts: p.fonts,
    css: p.css,
    accent,
    homeHref: base,
    homeLabel: p.dir === "rtl" ? "الرئيسية" : "Home",
    links: pages.map((x) => ({ title: x.title, href: `${base}${x.path}/`, path: x.path })),
  });
}
