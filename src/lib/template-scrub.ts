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

export function scrubTexts(slots: string[], overrides: Record<string, string> | undefined, brand: string, siteName: string, rtl = true): Record<string, string> {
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
    if (v !== t) out[String(i)] = v;
  });
  return out;
}
