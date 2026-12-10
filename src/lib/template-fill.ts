import { askAgent } from "@/lib/ai-agent";
import { listSlots } from "@/lib/template-site";
import { isExampleProse } from "@/lib/template-scrub";
import { menuCount, normalizeMenu, type TemplateMenu } from "@/lib/template-extras";

export interface FillInput {
  templateKey: string;
  name: string;
  about?: string;
  phone?: string;
  address?: string;
  lang: "ar" | "en";
  /** Only these slot indexes (e.g. the ones the owner has not written yet). */
  only?: number[];
}

/**
 * Pulls "id": "text" pairs out of the model's reply. Strict JSON first; if the reply was cut off or has stray text,
 * every complete pair is still kept, so one long answer never throws the whole batch away.
 */
export function parseFillReply(raw: string): Record<string, string> {
  const out: Record<string, string> = {};
  const m = raw.match(/\{[\s\S]*\}/);
  if (m) {
    try {
      const j = JSON.parse(m[0]) as Record<string, unknown>;
      for (const [k, v] of Object.entries(j)) if (typeof v === "string") out[k] = v;
      return out;
    } catch {
      /* fall through to the tolerant scan */
    }
  }
  for (const p of raw.matchAll(/"(\d{1,4})"\s*:\s*"((?:[^"\\\n]|\\.)*)"/g)) {
    try {
      out[p[1]] = JSON.parse(`"${p[2]}"`) as string;
    } catch {
      /* skip a malformed pair */
    }
  }
  return out;
}

/**
 * Asks the AI to rewrite the template's text snippets for a real business. Design, colours, fonts, images and motion
 * stay the template's own. Returns the replacement text per slot index; a failed batch just keeps the template text.
 */
export async function fillTemplate(i: FillInput, onProgress?: (done: number, total: number) => void): Promise<Record<string, string>> {
  const slots = listSlots(i.templateKey)
    .texts.map((t, k) => ({ i: k, t: t.replace(/\s+/g, " ") }))
    .filter((s) => s.t.length >= 2 && s.t.length <= 220 && (!i.only || i.only.includes(s.i)))
    .slice(0, 150);
  const language = i.lang === "ar" ? "Arabic" : "English";
  const out: Record<string, string> = {};
  const head =
    `You are rewriting the text of a ready-made website template so it fits a real business.\n` +
    `Business name: ${i.name}\nWhat they do and sell: ${i.about || "(not given)"}\n` +
    `Phone: ${i.phone || "(not given)"}\nAddress: ${i.address || "(not given)"}\n` +
    `Write every new text in ${language}.\n` +
    `Below are text snippets from the page, one per line as "id|text". Reply with ONLY a JSON object that maps id to the replacement text. ` +
    `Replace anything about the template's example business: its name, slogans, descriptions, products, services, menu items, prices, people, testimonials, address, phone, email and opening hours. ` +
    `Use the real business name wherever a brand name appears. Never invent a phone number or address: use the ones given, or leave that id out. ` +
    `${i.lang === "ar" ? "Translate navigation labels and buttons too. " : "Leave short navigation labels and buttons out unless they are wrong for this business. "}` +
    `Keep each replacement about as long as the original.\n\n`;
  /** One request for these slots; returns how many were rewritten. A failed request keeps the template text for now. */
  async function run(batch: typeof slots): Promise<number> {
    let n = 0;
    try {
      const raw = await askAgent([{ role: "user", content: head + batch.map((s) => `${s.i}|${s.t}`).join("\n") }]);
      const j = parseFillReply(raw);
      for (const s of batch) {
        const v = j[String(s.i)];
        if (typeof v === "string" && v.trim() && v.trim() !== s.t) {
          out[String(s.i)] = v.trim().slice(0, 400);
          n++;
        }
      }
    } catch {
      /* retried below in smaller pieces */
    }
    return n;
  }
  const batches: (typeof slots)[] = [];
  for (let k = 0; k < slots.length; k += 15) batches.push(slots.slice(k, k + 15));
  for (let b = 0; b < batches.length; b++) {
    await run(batches[b]);
    onProgress?.(b + 1, batches.length);
  }
  // Whatever is still the template's example sentences gets up to two more passes, in smaller requests.
  for (let pass = 0; pass < 2; pass++) {
    const left = slots.filter((s) => isExampleProse(s.t) && out[String(s.i)] === undefined);
    if (!left.length) break;
    for (let k = 0; k < left.length; k += 10) await run(left.slice(k, k + 10));
  }
  return out;
}

/** Templates whose example content includes a food menu the AI should replace with the business's own. */
export const MENU_FILL_KEYS = ["restaurant", "cafe", "bakery"];

/**
 * Builds a starter menu from what the owner said they sell. Prices are left empty on purpose (the AI must not invent them);
 * the owner fills them in the menu tab. Returns undefined when the AI gave nothing usable.
 */
export async function fillMenu(i: Pick<FillInput, "templateKey" | "name" | "about" | "lang">): Promise<TemplateMenu | undefined> {
  if (!MENU_FILL_KEYS.includes(i.templateKey) || !(i.about ?? "").trim()) return undefined;
  const language = i.lang === "ar" ? "Arabic" : "English";
  try {
    const raw = await askAgent([
      {
        role: "user",
        content:
          `Business: ${i.name}\nWhat they serve: ${i.about}\n\nWrite a starter menu for this business in ${language}, using ONLY the kinds of dishes and drinks they described (add the obvious companions of those dishes, nothing foreign to their cuisine). ` +
          `3 to 5 categories, 3 to 6 items each, each item with a short name and a one-line description. Do NOT include prices. ` +
          `Reply with ONLY JSON: {"title":"<menu title>","categories":[{"name":"…","items":[{"name":"…","desc":"…"}]}]}`,
      },
    ]);
    const m = raw.match(/\{[\s\S]*\}/);
    if (!m) return undefined;
    const j = JSON.parse(m[0]) as { title?: string; categories?: { name?: string; items?: { name?: string; desc?: string }[] }[] };
    const menu = normalizeMenu({
      title: j.title ?? "",
      currency: i.lang === "ar" ? "ج.م" : "EGP",
      categories: (j.categories ?? []).map((c) => ({ name: c.name ?? "", items: (c.items ?? []).map((x) => ({ name: x.name ?? "", desc: x.desc ?? "", price: "" })) })),
    });
    return menuCount(menu) >= 3 ? menu : undefined;
  } catch {
    return undefined;
  }
}
