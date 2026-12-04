import { resolveIcon } from "./icon-library";
import { safeHref, safeImageSrc } from "./safe-url";
import { FORM_PLACEHOLDER } from "./forms";
import { sanitizeCss, styleTags, normalizeFonts, type TemplateFonts } from "./template-extras";

/**
 * Extra pages for a template site ("About", "Contact", "Offers"...). The body is a tiny, forgiving
 * text format so owners and the AI agent can write it without breaking anything:
 *   # Heading   ## Sub-heading   - list item   ---   ![alt](image-url)   [Button label](link)   ? Question | Answer
 *   @form Name, Phone, Message | Send   (a real contact form; messages reach the owner's dashboard inbox)
 * Two or more image lines in a row become a gallery grid.
 * Everything else is a paragraph. All output is escaped; links and images go through the URL hardening.
 */
export interface ExtraPage {
  path: string;
  title: string;
  body: string;
}

export const MAX_PAGES = 12;
const RESERVED = new Set(["menu", "api", "sites", "_site", "assets", "admin"]);
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export const slugOf = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);

export function normalizePages(v: unknown): ExtraPage[] | undefined {
  if (!Array.isArray(v)) return undefined;
  const out: ExtraPage[] = [];
  const seen = new Set<string>();
  for (const raw of v) {
    if (out.length >= MAX_PAGES) break;
    if (!raw || typeof raw !== "object") continue;
    const o = raw as Record<string, unknown>;
    const title = typeof o.title === "string" ? o.title.trim().slice(0, 60) : "";
    const body = typeof o.body === "string" ? o.body.slice(0, 20000) : "";
    let path = typeof o.path === "string" ? slugOf(o.path) : "";
    if (!path) path = slugOf(title) || `page-${out.length + 1}`;
    if (!title || RESERVED.has(path) || seen.has(path)) continue;
    seen.add(path);
    out.push({ path, title, body });
  }
  return out.length ? out : undefined;
}

const url = (s: string) => safeHref(s.trim());

/** Renders the body text to safe HTML. */
export function bodyHtml(body: string): string {
  const lines = body.replace(/\r/g, "").split("\n");
  let html = "";
  let list: string[] = [];
  const flush = () => {
    if (list.length) html += `<ul>${list.map((l) => `<li>${esc(l)}</li>`).join("")}</ul>`;
    list = [];
  };
  let imgs: string[] = [];
  const flushImgs = () => {
    if (imgs.length === 1) html += imgs[0];
    else if (imgs.length > 1) html += `<div class="gal">${imgs.join("")}</div>`;
    imgs = [];
  };
  let para: string[] = [];
  const flushPara = () => {
    if (para.length) html += `<p>${para.map(esc).join("<br>")}</p>`;
    para = [];
  };
  for (const raw of lines) {
    const l = raw.trim();
    let m: RegExpExecArray | null;
    if (!/^!\[/.test(l)) flushImgs();
    if (!l) { flush(); flushPara(); continue; }
    if ((m = /^(#{1,2})\s+(.+)$/.exec(l))) { flush(); flushPara(); html += `<h${m[1].length + 1}>${esc(m[2])}</h${m[1].length + 1}>`; continue; }
    if ((m = /^[-*]\s+(.+)$/.exec(l))) { flushPara(); list.push(m[1]); continue; }
    flush();
    if (l === "---") { flushPara(); html += "<hr>"; continue; }
    if ((m = /^!\[([^\]]*)\]\(([^)\s]+)\)$/.exec(l))) {
      flushPara();
      const src = safeImageSrc(resolveIcon(m[2]));
      if (src) imgs.push(`<img src="${esc(src)}" alt="${esc(m[1])}" loading="lazy" decoding="async">`);
      continue;
    }
    if ((m = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(l))) {
      flushPara();
      const href = url(m[2]);
      if (href) html += `<p><a class="btn" href="${esc(href)}">${esc(m[1])}</a></p>`;
      continue;
    }
    if ((m = /^@form\s*(.*)$/i.exec(l))) {
      flushPara();
      const [fieldsRaw, sendRaw] = m[1].split("|");
      const fields = (fieldsRaw ?? "").split(",").map((f) => f.trim().slice(0, 40)).filter(Boolean).slice(0, 8);
      const names = fields.length ? fields : ["Name", "Phone", "Message"];
      const rows = names.map((f) => {
        const long = /msg|message|note|رسالة|ملاحظ|تفاصيل/i.test(f);
        const tel = /phone|tel|mobile|هاتف|تليفون|موبايل|رقم/i.test(f);
        const a = esc(f);
        return long ? `<label>${a}<textarea name="${a}" rows="4" maxlength="2000" required></textarea></label>` : `<label>${a}<input name="${a}" maxlength="200"${tel ? ' type="tel" inputmode="tel" autocomplete="tel"' : ""} required></label>`;
      });
      html += `<form class="frm" method="post" action="${FORM_PLACEHOLDER}">${rows.join("")}<input name="website" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px;opacity:0"><button class="btn" type="submit">${esc((sendRaw ?? "").trim().slice(0, 30) || "Send")}</button></form>`;
      continue;
    }
    if ((m = /^\?\s*(.+?)\s*\|\s*(.+)$/.exec(l))) { flushPara(); html += `<details><summary>${esc(m[1])}</summary><p>${esc(m[2])}</p></details>`; continue; }
    para.push(l);
  }
  flush();
  flushImgs();
  flushPara();
  return html;
}

const CSS = `*{box-sizing:border-box}html{overflow-x:hidden}body{margin:0;background:#faf7f2;color:#1b1b1b;font-family:system-ui,sans-serif;line-height:1.7;overflow-x:clip}
.pg-top{position:sticky;top:0;z-index:10;display:flex;align-items:center;gap:6px;padding:8px 12px;background:#fff;border-bottom:1px solid #0001;overflow-x:auto;scrollbar-width:none}.pg-top::-webkit-scrollbar{display:none}
.pg-top b{margin-inline-end:auto;white-space:nowrap;font-size:16px}.pg-top a{flex:none;min-height:44px;display:inline-flex;align-items:center;padding:0 12px;border-radius:12px;color:inherit;text-decoration:none;font-weight:600;font-size:15px}.pg-top a[aria-current=page]{background:var(--ac);color:#fff}
main{max-width:760px;margin:0 auto;padding:28px 16px 60px}main h2{font-size:clamp(28px,6vw,42px);line-height:1.2;margin:0 0 14px}main h3{font-size:clamp(20px,4vw,28px);margin:28px 0 8px}main p{margin:0 0 14px}main ul{padding-inline-start:22px;margin:0 0 14px}main img{display:block;width:100%;height:auto;border-radius:16px;margin:16px 0}main hr{border:0;border-top:1px solid #0002;margin:26px 0}
main details{background:#fff;border-radius:14px;padding:12px 16px;margin:0 0 10px;box-shadow:0 2px 8px -5px #0005}main summary{cursor:pointer;font-weight:700;min-height:28px}.gal{display:grid;grid-template-columns:repeat(2,1fr);gap:10px;margin:16px 0}.gal img{margin:0;aspect-ratio:1;object-fit:cover}@media(min-width:640px){.gal{grid-template-columns:repeat(3,1fr)}}main .frm{display:grid;gap:12px;position:relative}.frm label{display:grid;gap:4px;font-weight:600}.frm input,.frm textarea{width:100%;font:inherit;font-size:16px;padding:12px;border:1px solid #0003;border-radius:12px;background:#fff;color:inherit}.frm button{border:0;cursor:pointer;font:inherit;font-weight:700}.btn{display:inline-block;background:var(--ac);color:#fff;text-decoration:none;font-weight:700;border-radius:14px;padding:14px 22px;min-height:44px}`;

export interface PageDocOpts {
  dir: "ltr" | "rtl";
  siteName: string;
  /** Pre-built head extras (responsive base, theme colours). */
  head: string;
  fonts?: TemplateFonts;
  css?: string;
  accent: string;
  /** Link to the home page and to every extra page, already prefixed for where the site is published. */
  homeHref: string;
  homeLabel: string;
  links: { title: string; href: string; path: string }[];
}

export function pageDoc(page: ExtraPage, o: PageDocOpts): string {
  const nav = [`<a href="${esc(o.homeHref)}">${esc(o.homeLabel)}</a>`, ...o.links.map((l) => `<a href="${esc(l.href)}"${l.path === page.path ? ' aria-current="page"' : ""}>${esc(l.title)}</a>`)].join("");
  return `<!doctype html><html lang="${o.dir === "rtl" ? "ar" : "en"}" dir="${o.dir}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(page.title)} · ${esc(o.siteName)}</title><meta name="robots" content="index,follow"><style>:root{--ac:${/^#[0-9a-f]{3,8}$/i.test(o.accent) ? o.accent : "#FD6B47"}}${CSS}</style>${o.head}${styleTags(normalizeFonts(o.fonts), sanitizeCss(o.css))}</head><body><nav class="pg-top"><b>${esc(o.siteName)}</b>${nav}</nav><main><h2>${esc(page.title)}</h2>${bodyHtml(page.body)}</main></body></html>`;
}

/** Slim links bar added to the home page of a published site (before the footer) so visitors can reach the extra pages. */
export function pagesNavHtml(pages: ExtraPage[], hrefOf: (p: ExtraPage) => string, dir: "ltr" | "rtl"): string {
  if (!pages.length) return "";
  const links = pages.map((p) => `<a href="${esc(hrefOf(p))}">${esc(p.title)}</a>`).join("");
  return `<nav id="ws-pages" dir="${dir}" style="display:flex;flex-wrap:wrap;gap:8px;justify-content:center;padding:16px 12px;background:#0000000d;font-family:inherit"><style>#ws-pages a{min-height:44px;display:inline-flex;align-items:center;padding:0 16px;border-radius:12px;background:#fff;color:#152137;text-decoration:none;font-weight:700;box-shadow:0 2px 8px -5px #0006}</style>${links}</nav>`;
}

/** Ready-made starting pages per kind of business. */
export const PAGE_PRESETS: Record<string, { title: string; ar: string; body: string; bodyAr: string }[]> = {
  _all: [
    { title: "About us", ar: "من نحن", body: "# Our story\nTell customers who you are, how you started and what makes you different.\n- Quality you can trust\n- Friendly service\n- Fair prices\n---\n[Contact us](#)", bodyAr: "# حكايتنا\nاكتب هنا مين إحنا وبدأنا إزاي وإيه اللي بيميزنا.\n- جودة تقدر تثق فيها\n- خدمة محترمة\n- أسعار عادلة\n---\n[كلمنا](#)" },
    { title: "Contact", ar: "تواصل معنا", body: "# Get in touch\nWe would love to hear from you.\n- Phone: \n- Address: \n- Opening hours: \n@form Name, Phone, Message | Send", bodyAr: "# تواصل معنا\nيسعدنا نسمع منك.\n- التليفون: \n- العنوان: \n- مواعيد العمل: \n@form الاسم, رقم التليفون, الرسالة | ابعت" },
    { title: "Gallery", ar: "معرض الصور", body: "# Gallery\nA few moments from our place.\n![Photo 1](https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=800)\n![Photo 2](https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=800)\n![Photo 3](https://images.unsplash.com/photo-1521017432531-fbd92d768814?w=800)", bodyAr: "# معرض الصور\nلحظات من مكاننا.\n![صورة 1](https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=800)\n![صورة 2](https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=800)\n![صورة 3](https://images.unsplash.com/photo-1521017432531-fbd92d768814?w=800)" },
    { title: "FAQ", ar: "الأسئلة الشائعة", body: "# Frequently asked questions\n? Do you deliver? | Yes, ask us about delivery areas.\n? Can I book in advance? | Of course, just contact us.", bodyAr: "# الأسئلة الشائعة\n? بتوصلوا؟ | أيوه، اسألنا عن مناطق التوصيل.\n? ينفع أحجز قبلها؟ | طبعاً، كلمنا." },
  ],
  restaurant: [{ title: "Reservations", ar: "الحجز", body: "# Book a table\nCall or message us with the date, time and number of guests.\n[Call to book](tel:+20)", bodyAr: "# احجز طاولة\nكلمنا أو ابعتلنا التاريخ والوقت وعدد الأشخاص.\n[اتصل واحجز](tel:+20)" }],
  cafe: [{ title: "Events", ar: "الفعاليات", body: "# Events\nLive music, workshops and tastings.\n- Friday: live music\n- Saturday: coffee cupping", bodyAr: "# الفعاليات\nموسيقى حية وورش وتذوق.\n- الجمعة: موسيقى حية\n- السبت: تذوق قهوة" }],
  clinic: [{ title: "Our doctors", ar: "الأطباء", body: "# Our doctors\n## Dr. Name\nSpecialty and experience.", bodyAr: "# أطباؤنا\n## د. الاسم\nالتخصص والخبرة." }],
  salon: [{ title: "Price list", ar: "الأسعار", body: "# Price list\n- Haircut — 150\n- Colour — 400\n- Treatment — 300", bodyAr: "# قائمة الأسعار\n- قص شعر — 150\n- صبغة — 400\n- علاج — 300" }],
  gym: [{ title: "Schedule", ar: "الجدول", body: "# Class schedule\n- Mon: Yoga 7pm\n- Wed: HIIT 8pm", bodyAr: "# جدول الحصص\n- الاثنين: يوجا 7م\n- الأربعاء: HIIT 8م" }],
};

export function presetsFor(key: string) {
  return [...(PAGE_PRESETS[key] ?? []), ...PAGE_PRESETS._all];
}
