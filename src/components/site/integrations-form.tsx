"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { removeIntegration, saveIntegration } from "@/app/dashboard/sites/[slug]/integrations/actions";
import { PROVIDERS, type StoredIntegration } from "@/lib/site-integrations";

const USAGE: Record<string, string> = {
  d1: 'WebSide.d1.add("bookings", { name: "Sara", phone: "010…" })\nWebSide.d1.list("bookings")',
  supabase: 'WebSide.supabase.select("products")\nWebSide.supabase.signIn(email, password)\nWebSide.supabase.upload("images", "a.png", file)',
  firebase: 'WebSide.firebase.rtdb.get("orders")\nWebSide.firebase.auth.signIn(email, password)\nWebSide.firebase.storage.upload("a.png", file)',
  neon: 'WebSide.neon.auth.signIn(email, password)\nWebSide.neon.data.select("posts")',
};

function Card({ slug, def, item }: { slug: string; def: (typeof PROVIDERS)[number]; item?: StoredIntegration }) {
  const router = useRouter();
  const [vals, setVals] = useState<Record<string, string>>(item?.config ?? {});
  const [enabled, setEnabled] = useState(item?.enabled ?? true);
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  async function run(kind: "save" | "remove") {
    setBusy(kind);
    setMsg(null);
    const r = kind === "save" ? await saveIntegration(slug, def.id, vals, enabled) : await removeIntegration(slug, def.id);
    setBusy(null);
    if (!r.ok) return setMsg({ ok: false, text: r.error ?? "فشل." });
    setMsg({ ok: true, text: kind === "save" ? "اتحفظ. أعد نشر الموقع عشان يشتغل." : "اتشال." });
    if (kind === "remove") setVals({});
    router.refresh();
  }
  return (
    <section className="rounded-2xl border border-line bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold">{def.label}</h2>
        {item ? <span className="rounded-full bg-ink-soft px-2 py-0.5 text-xs">{item.enabled ? "مفعّل" : "متوقف"}</span> : null}
      </div>
      <p className="mt-1 text-sm text-muted">{def.desc}</p>
      <div className="mt-3 grid gap-3">
        {def.fields.map((f) => (
          <label key={f.key} className="grid gap-1 text-sm">
            <span className="font-medium">{f.label}{f.optional ? " (اختياري)" : ""}</span>
            <input dir="ltr" value={vals[f.key] ?? ""} onChange={(e) => setVals({ ...vals, [f.key]: e.target.value })} placeholder={f.placeholder} maxLength={400} className="h-11 rounded-xl border border-line px-3" />
          </label>
        ))}
      </div>
      <label className="mt-3 flex items-center gap-2 text-sm">
        <input type="checkbox" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} /> تفعيل في الموقع المنشور
      </label>
      <pre dir="ltr" className="mt-3 overflow-x-auto rounded-xl bg-ink-soft p-3 text-xs">{USAGE[def.id]}</pre>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button size="sm" loading={busy === "save"} disabled={busy !== null} onClick={() => run("save")}>حفظ</Button>
        {item ? <Button size="sm" variant="outline" loading={busy === "remove"} disabled={busy !== null} onClick={() => run("remove")}>إزالة</Button> : null}
      </div>
      {msg ? <p role={msg.ok ? "status" : "alert"} className={"mt-2 text-sm " + (msg.ok ? "text-success" : "text-danger")}>{msg.text}</p> : null}
    </section>
  );
}

export function IntegrationsForm({ slug, initial }: { slug: string; initial: StoredIntegration[] }) {
  return (
    <div className="mt-6 grid gap-4">
      {PROVIDERS.filter((p) => p.id !== "ai").map((p) => (
        <Card key={p.id} slug={slug} def={p} item={initial.find((i) => i.provider === p.id)} />
      ))}
    </div>
  );
}
