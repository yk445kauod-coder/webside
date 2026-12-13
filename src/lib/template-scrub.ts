// Ready-made templates ship with the author's own SEO tags, example business details and promo links.
// A customer's published site must not carry any of that, so it is removed or replaced here.

const attr = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

/** Head metadata, JSON-LD and links that belong to the template author or the example business. */
export function scrubMeta(html: string, siteName: string): string {
  const name = attr(siteName.trim().slice(0, 80));
  let o = html;
  // Whole-tag removals: these point at the template author's site or describe the template itself.
  o = o.replace(/<link\b[^>]*\brel=["']?(canonical|alternate)["']?[^>]*>\s*/gi, "");
  o = o.replace(/<meta\b[^>]*\b(?:property|name)=["'](?:og:url|og:image[^"']*|og:locale[^"']*|twitter:image[^"']*|twitter:site|twitter:creator|keywords)["'][^>]*>\s*/gi, "");
  o = o.replace(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>[\s\S]*?<\/script>\s*/gi, "");
  o = o.replace(/<!--[\s\S]*?(?:structured data|template page|replace it)[\s\S]*?-->\s*/gi, "");
  if (name) {
    o = o.replace(/<title>[\s\S]*?<\/title>/i, () => `<title>${name}</title>`);
    o = o.replace(/(<meta\b[^>]*\b(?:property|name)=["'](?:og:title|twitter:title|og:description|twitter:description|description|og:site_name)["'][^>]*\bcontent=")[^"]*(")/gi, (_m, a, b) => a + name + b);
    o = o.replace(/(<meta\b[^>]*\bcontent=")[^"]*("[^>]*\b(?:property|name)=["'](?:og:title|twitter:title|og:description|twitter:description|description|og:site_name)["'])/gi, (_m, a, b) => a + name + b);
  }
  // Links that would send visitors to the template author or to the example business's phone / mailbox.
  o = o.replace(/\bhref=(["'])(?:[^"']*mmrahmanbappi[^"']*|tel:[^"']*|mailto:[^"']*|https?:\/\/wa\.me\/[^"']*)\1/gi, 'href="#"');
  return o;
}

export interface TemplateBiz {
  about?: string;
  phone?: string;
  address?: string;
}

const LD_TYPE: Record<string, string> = {
  restaurant: "Restaurant",
  cafe: "CafeOrCoffeeShop",
  bakery: "Bakery",
  salon: "BeautySalon",
  clinic: "MedicalClinic",
  gym: "ExerciseGym",
  shop: "Store",
  jewellery: "JewelryStore",
  dental: "Dentist",
  law: "LegalService",
  realestate: "RealEstateAgent",
  hotel: "Hotel",
};

/**
 * Search and AI-answer metadata for a customer's own site: a real description (what the owner wrote about the business)
 * and LocalBusiness structured data with its phone and address, so it can be found and quoted as a local business.
 */
export function bizMeta(html: string, biz: TemplateBiz | undefined, siteName: string, key: string, rtl = true): string {
  const about = (biz?.about ?? "").replace(/\s+/g, " ").trim().slice(0, 160);
  const phone = (biz?.phone ?? "").trim().slice(0, 30);
  const address = (biz?.address ?? "").trim().slice(0, 160);
  let o = html;
  if (about) {
    const a = attr(about);
    const names = "(?:property|name)=[\"'](?:og:description|twitter:description|description)[\"']";
    o = o.replace(new RegExp(`(<meta\\b[^>]*\\b${names}[^>]*\\bcontent=")[^"]*(")`, "gi"), (_m, x, y) => x + a + y);
    o = o.replace(new RegExp(`(<meta\\b[^>]*\\bcontent=")[^"]*("[^>]*\\b${names})`, "gi"), (_m, x, y) => x + a + y);
  }
  const ld: Record<string, unknown> = { "@context": "https://schema.org", "@type": LD_TYPE[key] ?? "LocalBusiness", name: siteName.trim().slice(0, 80), inLanguage: rtl ? "ar" : "en" };
  if (about) ld.description = about;
  if (phone) ld.telephone = phone;
  if (address) ld.address = { "@type": "PostalAddress", streetAddress: address };
  if (!phone && !address && !about) return o;
  const tag = `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>`;
  return /<\/head>/i.test(o) ? o.replace(/<\/head>/i, () => tag + "</head>") : o;
}

const PHONE = /\+?\d[\d\s().-]{7,}\d/g;
const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;

/** The example business's name: the part of the template title after the last "|". */
export function exampleBrand(src: string): string {
  const m = /<title>([\s\S]*?)<\/title>/i.exec(src);
  const t = (m?.[1] ?? "").replace(/&amp;/g, "&");
  const i = t.lastIndexOf("|");
  return i >= 0 ? t.slice(i + 1).trim() : "";
}

/**
 * Overrides for text slots the AI or the owner left untouched but that still carry the example business:
 * its name becomes the customer's, phone numbers and emails are blanked. Existing overrides win.
 */
/** Four or more words with letters in them: a sentence or paragraph, not a navigation label. */
export function isExampleProse(t: string): boolean {
  const w = t.trim().split(/\s+/);
  return w.length >= 4 && /\p{L}{3}/u.test(t);
}

/** Slot indexes that still hold the template's example sentences (nothing was written for them). */
export function exampleLeft(slots: string[], texts: Record<string, string> | undefined): number[] {
  const r: number[] = [];
  slots.forEach((t, i) => {
    const v = texts?.[String(i)];
    if (isExampleProse(t) && (v === undefined || v.trim() === t.trim())) r.push(i);
  });
  return r;
}

/** The example business's prices ("$4.50", "£39", "€20k", "25 USD"): the customer enters their own. */
const MONEY = /[$€£]\s?\d[\d.,]*\s?[kK]?|\b\d[\d.,]*\s?(?:USD|EUR|GBP|EGP)\b/g;

/** Example testimonials (invented people praising the example business) are hidden until the owner has real ones. */
export const FAKE_REVIEWS: Record<string, string> = { shop: "#reviews", agency: ".big-quote" };

/** What a text slot is: heading, link, button, or other text. */
export type SlotKind = "h" | "a" | "b" | "t";

/** The neutral text shown in a slot nobody has written yet: it says what goes there, never what the example business said. */
export function placeholderFor(kind: SlotKind, original: string, rtl: boolean): string {
  if (isExampleProse(original)) return rtl ? "اكتب نصك هنا" : "Write your text here";
  if (kind === "h") return rtl ? "عنوان هنا" : "Heading";
  if (kind === "b") return rtl ? "زر" : "Button";
  if (kind === "a") return rtl ? "رابط" : "Link";
  return rtl ? "اكتب هنا" : "Text";
}

export function scrubTexts(slots: string[], overrides: Record<string, string> | undefined, brand: string, siteName: string, rtl = true, kinds?: SlotKind[]): Record<string, string> {
  const out: Record<string, string> = { ...(overrides ?? {}) };
  const nm = siteName.trim();
  const rx = brand ? new RegExp(brand.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi") : null;
  // A brand set in several elements ("Torque" + "Street", "Far" + "&" + "Wide"): the first piece becomes the name, the rest are blanked.
  const norm = (x: string) => x.replace(/&amp;/g, "&").trim().toLowerCase();
  const parts = brand ? brand.replace(/&amp;/g, "&").split(/\s+/).map((x) => x.toLowerCase()) : [];
  const split = new Set<number>();
  if (nm && parts.length > 1) {
    for (let i = 0; i < slots.length; i++) {
      let k = 0;
      while (k < parts.length && i + k < slots.length && norm(slots[i + k]) === parts[k]) k++;
      if (k >= 2) {
        out[String(i)] ??= nm;
        split.add(i);
        for (let j = 1; j < k; j++) { out[String(i + j)] ??= ""; split.add(i + j); }
        i += k - 1;
      }
    }
  }
  slots.forEach((t, i) => {
    if (out[String(i)] !== undefined || split.has(i)) return;
    let v = t;
    if (rx && nm) v = v.replace(rx, () => nm);
    if (/^\d[\d.,]*$/.test(t.trim()) && /^[$€£]$/.test((slots[i - 1] ?? "").trim())) v = "—"; // symbol and amount sit in separate elements
    v = v.replace(EMAIL, "—").replace(PHONE, "—").replace(MONEY, "—");
    // Example paragraphs and sentences describe someone else's business: until the owner (or the AI) writes their own, show a prompt, never the example.
    if (v === t && isExampleProse(t)) v = rtl ? "اكتب نصك هنا" : "Write your text here";
    // Strict mode (kinds given): every slot with words is the example business's text until someone writes their own.
    if (kinds && /\p{L}/u.test(t) && !(rx && nm && norm(t) === norm(brand))) v = placeholderFor(kinds[i] ?? "t", t, rtl);
    if (v !== t) out[String(i)] = v;
  });
  return out;
}

/** A string literal in a page script that is text for visitors (a product, a room, a doctor, a sentence), not code. */
function isScriptText(s: string): boolean {
  if (s.length < 6 || s.length > 400 || !/\s/.test(s.trim()) || !/\p{L}{3}/u.test(s)) return false;
  if (/^\s*[.#[\]:/@<$&*+>~-]/.test(s) || /[{};=<>()\\|]|:\/\/|\$\{/.test(s)) return false;
  // Data text starts with a capital (or a non-Latin letter); class lists, selectors, events and CSS values are lower-case.
  return /^\s*(?:\p{Lu}|[^\x00-\u024f\s\d\p{P}]|\d+[^\s]*\s+\p{L})/u.test(s);
}

const SCRIPT = /(<script\b(?![^>]*(?:ld\+json|src=))[^>]*>)([\s\S]*?)(<\/script>)/gi;
const LITERAL = /(["'`])((?:(?!\1)[^\\\n]|\\.)*)\1/g;

/** Text for a JS string literal opened with quote `q`. */
const jsText = (v: string, q: string) => v.replace(/\\/g, "\\\\").split(q).join("\\" + q).replace(/\r?\n/g, "\\n").replace(/<\//g, "<\\/").replace(/\$\{/g, "\\${");

/** The visitor-facing strings inside a template's scripts, in document order. They are text slots too, numbered after the page's own. */
export function scriptTexts(html: string): string[] {
  const out: string[] = [];
  for (const m of html.matchAll(SCRIPT))
    rewriteLiterals(m[2], (t) => {
      out.push(t);
      return null;
    });
  return out;
}

const htmlEsc = (v: string) => v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/**
 * Visits, in document order, every piece of visitor-facing text a script contains: whole data strings, and the words a
 * script writes into the page inside markup (`<b>Open now</b> · until ${t}`), including strings nested in `${}`.
 * `fn` gets the text and returns its replacement, or null to keep it; returns the rewritten code.
 */
function rewriteLiterals(code: string, fn: (text: string) => string | null): string {
  return code.replace(LITERAL, (lit: string, q: string, inner: string) => {
    if (isScriptText(inner)) {
      const v = fn(inner);
      return v === null ? lit : q + jsText(v, q) + q;
    }
    if (!/<[a-z/]|\$\{/i.test(inner)) return lit;
    let changed = false;
    const tagged = /<[a-z]/i.test(inner);
    const done = inner.replace(/<[^>]*>|\$\{[^}]*\}|[^<$]+|\$/g, (tok: string) => {
      if (tok[0] === "<" || tok === "$") return tok;
      if (tok.startsWith("${")) {
        const ex = rewriteLiterals(tok.slice(2, -1), fn);
        if (ex !== tok.slice(2, -1)) changed = true;
        return "${" + ex + "}";
      }
      if (!/\p{L}{3}/u.test(tok) || /[{}();=\\|]/.test(tok)) return tok;
      const text = tok.trim();
      // Inside real markup any words are page text; in a plain template string (a selector, a URL, a class list) only prose is.
      if (!tagged && !isScriptText(text.replace(/^[^\p{L}\d]+/u, ""))) return tok;
      const v = fn(text);
      if (v === null) return tok;
      changed = true;
      return tok.slice(0, tok.indexOf(text)) + jsText(htmlEsc(v), q) + tok.slice(tok.indexOf(text) + text.length);
    });
    return changed ? q + done + q : lit;
  });
}

/**
 * Many templates draw their menus, product lists, rooms, doctors and news from data inside the page's own script.
 * That text is the example business's too: on a customer's site each piece becomes the owner's text (slot `base + n`)
 * or a placeholder, like everything else.
 */
export function scrubScripts(html: string, rtl = true, texts?: Record<string, string>, base = 0): string {
  let n = 0;
  return html.replace(SCRIPT, (_m, a: string, body: string, z: string) => {
    const done = rewriteLiterals(body, (orig) => {
      const v = texts?.[String(base + n++)];
      return typeof v === "string" && v.trim() ? v.trim().slice(0, 400) : placeholderFor("t", orig, rtl);
    });
    return a + done + z;
  });
}

/** Attribute text that describes the example business: image descriptions, field hints and tooltips. */
export function scrubAttrs(html: string, rtl = true): string {
  const hint = rtl ? "اكتب هنا" : "Type here";
  return html
    .replace(/(<img\b[^>]*?\balt=")[^"]*(")/gi, "$1$2")
    .replace(/(<(?:input|textarea)\b[^>]*?\bplaceholder=")[^"]*(")/gi, (_m, a: string, b: string) => a + hint + b)
    .replace(/(<(?!title\b)[a-z][^>]*?)\s+title="[^"]*"/gi, "$1");
}
