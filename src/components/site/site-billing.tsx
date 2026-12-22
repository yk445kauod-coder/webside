"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { requestSubscription } from "@/app/dashboard/billing/actions";
import { SITE_PLANS, type SitePlan } from "@/lib/limits";

const planAr = (p: string) => (p === "dynamic" ? "كتالوج ديناميك" : "منيو وكتالوج");
import { amountFor, type Pricing } from "@/lib/pricing";
import type { PaymentMethod } from "@/lib/pay-config";
import { STATUS_AR, daysLeft, isLive, type SubRow } from "@/lib/billing";
import { formatDate } from "@/lib/utils";

export interface BillingSite {
  id: string;
  name: string;
  slug: string;
  plan: SitePlan;
  subs: SubRow[];
}

export function SiteBilling({ site, pricing, methods }: { site: BillingSite; pricing: Pricing; methods: PaymentMethod[] }) {
  const router = useRouter();
  const [plan, setPlan] = useState<SitePlan>(site.plan);
  const [ref, setRef] = useState("");
  const [methodId, setMethodId] = useState(methods[0]?.id ?? "");
  const method = methods.find((m) => m.id === methodId) ?? methods[0];
  const firstEver = !site.subs.some((x) => x.status === "active");
  const due = amountFor(pricing, plan, firstEver);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const live = site.subs.filter((s) => isLive(s)).sort((a, b) => (b.period_end ?? "").localeCompare(a.period_end ?? ""))[0];
  const pending = site.subs.find((s) => s.status === "pending");
  const expired = !live && site.subs.some((s) => s.status === "active");

  async function send() {
    setBusy(true);
    setMsg(null);
    let r: { ok: boolean; error?: string };
    try {
      r = await requestSubscription(site.id, plan, `${method ? method.label + ": " : ""}${ref}`);
    } catch {
      r = { ok: false, error: "حصلت مشكلة في الاتصال. جرّب تاني." };
    }
    setBusy(false);
    setMsg({ ok: r.ok, text: r.ok ? "اتبعت الطلب. هيتفعّل أول ما نتأكد من التحويل." : (r.error ?? "حصلت مشكلة.") });
    if (r.ok) {
      setRef("");
      router.refresh();
    }
  }

  return (
    <section className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-5" dir="rtl">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="ws-h2">{site.name}</h2>
        {live ? <Badge tone="success">{STATUS_AR.active} · باقي {daysLeft(live)} يوم</Badge> : pending ? <Badge tone="warning">{STATUS_AR.pending}</Badge> : expired ? <Badge tone="danger">{STATUS_AR.expired}</Badge> : <Badge>مفيش اشتراك</Badge>}
      </div>
      {live ? (
        <p className="text-sm text-muted">
          باقة {planAr(live.plan)} · ينتهي في {formatDate(live.period_end as string)}
        </p>
      ) : null}

      {!pending ? (
        <div className="flex flex-col gap-3">
          <div className="grid gap-2 sm:grid-cols-3">
            {SITE_PLANS.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPlan(p)}
                aria-pressed={plan === p}
                className={`min-h-11 rounded-xl border p-3 text-start text-sm ${plan === p ? "border-copper bg-copper-soft" : "border-line bg-surface"}`}
              >
                <span className="block font-semibold">{planAr(p)}</span>
                <span className="text-muted">
                  {pricing.plans[p].hosting} ج/شهر استضافة · {pricing.plans[p].pages} صفحات
                </span>
              </button>
            ))}
          </div>
          <p className="text-sm leading-7">
            المطلوب: <b>{due} جنيه</b>
            {firstEver && pricing.plans[plan].setup > 0 ? <span className="text-muted"> (تأسيس {pricing.plans[plan].setup} + أول شهر استضافة {pricing.plans[plan].hosting})</span> : null}
          </p>
          {methods.length ? (
            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap gap-2">
                {methods.map((m) => (
                  <button key={m.id} type="button" onClick={() => setMethodId(m.id)} aria-pressed={method?.id === m.id} className={`min-h-11 rounded-xl border px-3 text-sm ${method?.id === m.id ? "border-copper bg-copper-soft" : "border-line"}`}>
                    {m.label}
                  </button>
                ))}
              </div>
              {method ? (
                <p className="text-sm leading-7 text-muted">
                  {method.account ? <>حوّل على <span dir="ltr" className="font-mono">{method.account}</span>. </> : null}
                  {method.instructions} واكتب رقم العملية أو اسمك اللي حوّلت بيه:
                </p>
              ) : null}
            </div>
          ) : (
            <p className="rounded-xl border border-dashed border-line px-3 py-2 text-sm text-muted">طرق الدفع لسه متحددتش. كلّمنا وهنبعتلك بيانات التحويل.</p>
          )}
          <input value={ref} onChange={(e) => setRef(e.target.value)} maxLength={200} aria-label="مرجع التحويل" placeholder="رقم العملية / اسم المحوِّل" className="min-h-11 rounded-xl border border-line px-3 text-base" />
          <div>
            <Button loading={busy} disabled={busy || ref.trim().length < 3} onClick={send}>
              {live ? "جدّد الاشتراك" : "اطلب الاشتراك"}
            </Button>
          </div>
        </div>
      ) : (
        <p className="text-sm text-muted">طلبك ({planAr(pending.plan)}) اتبعت وبيتراجع.</p>
      )}
      {msg ? (
        <p role="status" className={`text-sm ${msg.ok ? "text-success" : "text-danger"}`}>
          {msg.text}
        </p>
      ) : null}

      {site.subs.length ? (
        <ul className="divide-y divide-line text-sm">
          {site.subs.map((s) => (
            <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
              <span>
                {planAr(s.plan)} · {s.amount_egp} ج · {formatDate(s.created_at)}
              </span>
              <Badge tone={s.status === "active" ? "success" : s.status === "rejected" ? "danger" : "neutral"}>{s.status === "active" && !isLive(s) ? STATUS_AR.expired : STATUS_AR[s.status]}</Badge>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
