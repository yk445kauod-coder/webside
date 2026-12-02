import { askAgent } from "@/lib/ai-agent";
import { listSlots } from "@/lib/template-site";
import { isExampleProse } from "@/lib/template-scrub";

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
      const m = raw.match(/\{[\s\S]*\}/);
      if (m) {
        const j = JSON.parse(m[0]) as Record<string, unknown>;
        for (const s of batch) {
          const v = j[String(s.i)];
          if (typeof v === "string" && v.trim() && v.trim() !== s.t) {
            out[String(s.i)] = v.trim().slice(0, 400);
            n++;
          }
        }
      }
    } catch {
      /* retried below in smaller pieces */
    }
    return n;
  }
  const batches: (typeof slots)[] = [];
  for (let k = 0; k < slots.length; k += 30) batches.push(slots.slice(k, k + 30));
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
