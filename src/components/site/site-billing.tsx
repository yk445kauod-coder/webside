"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { requestSubscription } from "@/app/dashboard/billing/actions";
import { PLAN_LIMITS, PLAN_PRICING_EGP, SITE_PLANS, type SitePlan } from "@/lib/limits";
import { STATUS_AR, daysLeft, isLive, type SubRow } from "@/lib/billing";
import { formatDate } from "@/lib/utils";

export interface BillingSite {
  id: string;
  name: string;
  slug: string;
  plan: SitePlan;
  subs: SubRow[];
}

export function SiteBilling({ site, instapay }: { site: BillingSite; instapay: string }) {
  const router = useRouter();
  const [plan, setPlan] = useState<SitePlan>(site.plan);
  const [ref, setRef] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const live = site.subs.filter((s) => isLive(s)).sort((a, b) => (b.period_end ?? "").localeCompare(a.period_end ?? ""))[0];
  const pending = site.subs.find((s) => s.status === "pending");
  const expired = !live && site.subs.some((s) => s.status === "active");

  async function send() {
    setBusy(true);
    setMsg(null);
    const r = await requestSubscription(site.id, plan, ref);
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
          باقة {PLAN_LIMITS[live.plan].label} · ينتهي في {formatDate(live.period_end as string)}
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
                <span className="block font-semibold">{PLAN_LIMITS[p].label}</span>
                <span className="text-muted">
                  {PLAN_PRICING_EGP[p].monthly} ج/شهر · {PLAN_LIMITS[p].pages} صفحات
                </span>
              </button>
            ))}
          </div>
          <p className="text-sm leading-7 text-muted">
            حوّل {PLAN_PRICING_EGP[plan].monthly} جنيه على InstaPay{instapay ? <> ({<span dir="ltr" className="font-mono">{instapay}</span>})</> : null} واكتب رقم العملية أو اسمك اللي حوّلت بيه:
          </p>
          <input value={ref} onChange={(e) => setRef(e.target.value)} maxLength={200} aria-label="مرجع التحويل" placeholder="رقم العملية / اسم المحوِّل" className="min-h-11 rounded-xl border border-line px-3 text-base" />
          <div>
            <Button loading={busy} disabled={busy || ref.trim().length < 3} onClick={send}>
              {live ? "جدّد الاشتراك" : "اطلب الاشتراك"}
            </Button>
          </div>
        </div>
      ) : (
        <p className="text-sm text-muted">طلبك ({PLAN_LIMITS[pending.plan].label}) اتبعت وبيتراجع.</p>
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
                {PLAN_LIMITS[s.plan].label} · {s.amount_egp} ج · {formatDate(s.created_at)}
              </span>
              <Badge tone={s.status === "active" ? "success" : s.status === "rejected" ? "danger" : "neutral"}>{s.status === "active" && !isLive(s) ? STATUS_AR.expired : STATUS_AR[s.status]}</Badge>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
