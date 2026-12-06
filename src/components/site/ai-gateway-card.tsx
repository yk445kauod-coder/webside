"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { removeAiGateway, saveAiGateway } from "@/app/dashboard/sites/[slug]/integrations/actions";

export function AiGatewayCard({ slug, active, ready }: { slug: string; active: boolean; ready: boolean }) {
  const router = useRouter();
  const [v, setV] = useState({ url: "", token: "", model: "" });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const inp = "h-11 rounded-xl border border-line px-3";
  async function run(rm: boolean) {
    setBusy(true);
    const r = rm ? await removeAiGateway(slug) : await saveAiGateway(slug, v.url, v.token, v.model);
    setBusy(false);
    setMsg(r.ok ? { ok: true, text: rm ? "اتشال." : "اتحفظ مشفّر. أعد نشر الموقع عشان WebSide.ai يشتغل." } : { ok: false, text: r.error ?? "فشل." });
    if (r.ok) {
      setV({ url: "", token: "", model: "" });
      router.refresh();
    }
  }
  return (
    <section className="rounded-2xl border border-line bg-white p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-semibold">Neon AI Gateway (سري على السيرفر)</h2>
        {active ? <span className="rounded-full bg-ink-soft px-2 py-0.5 text-xs">مفعّل</span> : null}
      </div>
      <p className="mt-1 text-sm text-muted">التوكن بيتشفّر AES-256 عندنا ومبيرجعش للشاشة ولا بيظهر في الموقع. الموقع بيكلّم الـ Gateway عن طريق بروكسي بحد 60 طلب في الساعة.</p>
      {!ready ? <p className="mt-2 rounded-xl bg-ink-soft p-3 text-sm">تخزين الأسرار محتاج متغير <code dir="ltr">WS_SECRET_KEY</code> على السيرفر (إدارة WebSide بتضيفه).</p> : null}
      <div className="mt-3 grid gap-3">
        <input dir="ltr" value={v.url} onChange={(e) => setV({ ...v, url: e.target.value })} placeholder="https://…/v1 (متوافق مع OpenAI)" className={inp} />
        <input type="password" dir="ltr" autoComplete="off" value={v.token} onChange={(e) => setV({ ...v, token: e.target.value })} placeholder={active ? "•••••• (اكتب توكن جديد للتغيير)" : "التوكن"} className={inp} />
        <input dir="ltr" value={v.model} onChange={(e) => setV({ ...v, model: e.target.value })} placeholder="model (اختياري)" className={inp} />
      </div>
      <pre dir="ltr" className="mt-3 overflow-x-auto rounded-xl bg-ink-soft p-3 text-xs">{'WebSide.ai.chat("اكتب وصف للمنتج").then(text => …)'}</pre>
      <div className="mt-3 flex gap-2">
        <Button size="sm" loading={busy} disabled={busy || !ready || !v.url || !v.token} onClick={() => run(false)}>حفظ</Button>
        {active ? <Button size="sm" variant="outline" disabled={busy} onClick={() => run(true)}>إزالة</Button> : null}
      </div>
      {msg ? <p role={msg.ok ? "status" : "alert"} className={"mt-2 text-sm " + (msg.ok ? "text-success" : "text-danger")}>{msg.text}</p> : null}
    </section>
  );
}
