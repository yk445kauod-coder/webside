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
 * stay the template's own. Returns the new text per slot index; slots the AI never answered show a placeholder, never the example text.
 */
export async function fillTemplate(i: FillInput, onProgress?: (done: number, total: number) => void): Promise<Record<string, string>> {
  const all = listSlots(i.templateKey);
  // Every text with words in it is the example business's until it is rewritten: they all go to the AI, not just the long ones.
  const slots = all.texts
    .map((t, k) => ({ i: k, t: t.replace(/\s+/g, " ").trim(), kind: all.kinds[k] ?? "t" }))
    .filter((s) => /\p{L}/u.test(s.t) && s.t.length <= 300 && (!i.only || i.only.includes(s.i)))
    .slice(0, 400);
  const language = i.lang === "ar" ? "Arabic" : "English";
  const out: Record<string, string> = {};
  const head =
    `You are writing ALL the text of a website for a real business, using a ready-made template's layout.\n` +
    `Business name: ${i.name}\nWhat they do and sell: ${i.about || "(not given)"}\n` +
    `Phone: ${i.phone || "(not given)"}\nAddress: ${i.address || "(not given)"}\n` +
    `Write every new text in ${language}.\n` +
    `Below are the page's text slots, one per line as "id|kind|example text". kind is h (heading), a (link), b (button) or t (other text). ` +
    `The example text only shows the size and role of the slot: it belongs to a different business, so NEVER copy its wording, names, places, people or numbers. ` +
    `Reply with ONLY a JSON object that maps EVERY id to new text for this business: its name, slogans, descriptions, products, services, menu items, team, testimonials, FAQs, navigation labels and buttons. ` +
    `Use the real business name wherever a brand name appears. Never invent a phone number, e-mail, address, price or statistic: use the ones given, or write a neutral phrase that needs none. ` +
    `Keep each replacement about as long as the example, and make slots in the same list consistent with each other.\n\n`;
  /** One request for these slots; returns how many were written. */
  async function run(batch: typeof slots): Promise<number> {
    let n = 0;
    try {
      const raw = await askAgent([{ role: "user", content: head + batch.map((s) => `${s.i}|${s.kind}|${s.t}`).join("\n") }]);
      const j = parseFillReply(raw);
      for (const s of batch) {
        const v = j[String(s.i)];
        // A short generic label ("Home", "Contact") may legitimately come back unchanged; anything longer must be new.
        if (typeof v === "string" && v.trim() && (v.trim() !== s.t || s.t.split(/\s+/).length <= 2)) {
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
  for (let k = 0; k < slots.length; k += 20) batches.push(slots.slice(k, k + 20));
  let done = 0;
  // Three requests at a time keeps a 150-slot page to well under a minute.
  for (let g = 0; g < batches.length; g += 3) {
    await Promise.all(
      batches.slice(g, g + 3).map(async (b) => {
        await run(b);
        onProgress?.(++done, batches.length);
      }),
    );
  }
  // Whatever is still unwritten gets up to two more passes, in smaller requests.
  for (let pass = 0; pass < 2; pass++) {
    const left = slots.filter((s) => out[String(s.i)] === undefined);
    if (!left.length) break;
    const chunks: (typeof slots)[] = [];
    for (let k = 0; k < left.length; k += 10) chunks.push(left.slice(k, k + 10));
    for (let g = 0; g < chunks.length; g += 3) await Promise.all(chunks.slice(g, g + 3).map(run));
  }
  // The AI is down or ignored these: use what the owner typed for the slots we can recognise, so the site is never all placeholders.
  const rest = offlineFill(i, slots.filter((s) => out[String(s.i)] === undefined));
  for (const k of Object.keys(rest)) out[k] = rest[k];
  return out;
}

/** Without the AI: the first heading becomes the business name, the first paragraph its description, phone-like slots its phone. */
export function offlineFill(i: FillInput, slots: { i: number; t: string; kind: string }[]): Record<string, string> {
  const out: Record<string, string> = {};
  let name = false;
  let about = false;
  for (const s of slots) {
    if (!name && s.kind === "h" && i.name.trim()) {
      out[String(s.i)] = i.name.trim().slice(0, 80);
      name = true;
    } else if (!about && s.kind === "t" && isExampleProse(s.t) && i.about?.trim()) {
      out[String(s.i)] = i.about.trim().slice(0, 300);
      about = true;
    } else if (i.phone?.trim() && /^[+()\d][\d\s().+-]{6,}$/.test(s.t)) {
      out[String(s.i)] = i.phone.trim().slice(0, 30);
    }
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
