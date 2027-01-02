"use client";

// Manual editing of the page data: theme, sections, their texts, images and links.
import { useState } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { ACCENTS, FONTS, imageSlots, linkSlots, textSlots, type Doc, type Library, type Op } from "@/lib/blocks";

const SWATCH: Record<string, string> = { indigo: "#6366f1", violet: "#8b5cf6", rose: "#f43f5e", orange: "#f97316", amber: "#f59e0b", emerald: "#10b981", teal: "#14b8a6", sky: "#0ea5e9", stone: "#78716c", red: "#ef4444" };
const field = "min-h-10 w-full rounded-xl border border-white/10 bg-white/5 px-3 text-base text-zinc-100";

export function BlocksPanel({ doc, lib, onOps }: { doc: Doc; lib: Library; onOps: (ops: Op[]) => void }) {
  const [open, setOpen] = useState("");
  const names = Object.keys(lib);
  const cats = [...new Set(names.map((n) => n.split("/")[0]))];
  const [cat, setCat] = useState(cats[0] ?? "");
  const [pick, setPick] = useState("");
  const inCat = names.filter((n) => n.startsWith(`${cat}/`));
  const chosen = inCat.includes(pick) ? pick : inCat[0];
  const btn = "grid size-10 shrink-0 place-items-center rounded-xl hover:bg-white/10";
  return (
    <div className="h-full space-y-3 overflow-y-auto rounded-2xl border border-white/10 bg-[#11111b] p-3">
      <div className="flex flex-wrap gap-2">
        {ACCENTS.map((a) => (
          <button key={a} type="button" aria-label={a} aria-pressed={doc.accent === a} onClick={() => onOps([{ op: "theme", accent: a }])} className="size-9 rounded-full border-2 border-transparent aria-pressed:border-white" style={{ background: SWATCH[a] }} />
        ))}
      </div>
      <select aria-label="الخط" value={doc.font} onChange={(e) => onOps([{ op: "theme", font: e.target.value }])} className={field}>
        {FONTS.map((f) => <option key={f} value={f} className="text-black">{f}</option>)}
      </select>
      <div className="flex gap-2">
        <select aria-label="نوع القسم" value={cat} onChange={(e) => setCat(e.target.value)} className={field}>
          {cats.map((c) => <option key={c} value={c} className="text-black">{c}</option>)}
        </select>
        <select aria-label="شكل القسم" value={chosen} onChange={(e) => setPick(e.target.value)} className={field}>
          {inCat.map((n) => <option key={n} value={n} className="text-black">{n.split("/")[1]}</option>)}
        </select>
        <button type="button" aria-label="ضيف القسم" onClick={() => onOps([{ op: "add", c: chosen }])} className={`${btn} bg-violet-600`}><Plus className="size-5" aria-hidden /></button>
      </div>
      {doc.blocks.map((b, n) => (
        <div key={b.id} className="rounded-xl border border-white/10">
          <div className="flex items-center gap-1 p-1">
            <button type="button" onClick={() => setOpen(open === b.id ? "" : b.id)} aria-expanded={open === b.id} className="min-h-10 flex-1 px-2 text-start text-sm" dir="ltr">{b.c}</button>
            <button type="button" aria-label="لفوق" onClick={() => onOps([{ op: "move", id: b.id, at: n - 1 }])} className={btn}><ArrowUp className="size-4" aria-hidden /></button>
            <button type="button" aria-label="لتحت" onClick={() => onOps([{ op: "move", id: b.id, at: n + 1 }])} className={btn}><ArrowDown className="size-4" aria-hidden /></button>
            <button type="button" aria-label="امسح" onClick={() => onOps([{ op: "remove", id: b.id }])} className={btn}><Trash2 className="size-4 text-red-300" aria-hidden /></button>
          </div>
          {open === b.id ? (
            <div className="space-y-2 border-t border-white/10 p-2">
              {textSlots(lib[b.c] ?? "").map((s) => (
                <input key={s.i} aria-label={`نص ${s.i + 1}`} defaultValue={b.texts[s.i] ?? s.text} onBlur={(e) => e.target.value !== (b.texts[s.i] ?? s.text) && onOps([{ op: "text", id: b.id, i: s.i, value: e.target.value }])} className={field} />
              ))}
              {imageSlots(lib[b.c] ?? "").map((src, i) => (
                <input key={`img${i}`} dir="ltr" aria-label={`صورة ${i + 1}`} placeholder="https://… رابط صورة" defaultValue={b.images[i] ?? ""} onBlur={(e) => e.target.value && onOps([{ op: "image", id: b.id, i, value: e.target.value }])} className={field} />
              ))}
              {linkSlots(lib[b.c] ?? "").map((href, i) => (
                <input key={`a${i}`} dir="ltr" aria-label={`رابط ${i + 1}`} placeholder="https:// أو tel: أو #" defaultValue={b.links[i] ?? ""} onBlur={(e) => e.target.value && onOps([{ op: "link", id: b.id, i, value: e.target.value }])} className={field} />
              ))}
            </div>
          ) : null}
        </div>
      ))}
    </div>
  );
}
