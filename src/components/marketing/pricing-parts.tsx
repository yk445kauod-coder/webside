import Link from "next/link";
import { Check, X } from "lucide-react";
import { PLAN_LIMITS, SITE_PLANS, type SitePlan } from "@/lib/limits";
import type { Pricing } from "@/lib/pricing";
import { PLAN_TIER, TIER_LIMITS } from "@/lib/account-plans";

type Tr = ((s: string) => string) & { lang: string };
const fmt = (n: number) => n.toLocaleString("en-US");
const sitesLabel = (n: number | null, ar: boolean) => (n === null ? (ar ? "مواقع بلا حد" : "Unlimited sites") : ar ? `${n} مواقع جديدة في الشهر` : `${n} new sites a month`);
const editsLabel = (n: number | null, ar: boolean) => (n === null ? (ar ? "تعديلات بلا حد" : "Unlimited edits") : ar ? `${n} تعديلات بعد النشر في الشهر` : `${n} post-publish edits a month`);

/** Honest list of what no plan includes. */
export const NOT_INCLUDED = (ar: boolean) =>
  ar ? ["متجر إلكتروني كامل", "الدفع أونلاين", "تطبيق موبايل"] : ["A full online store", "Online payment", "A mobile app"];

export function PlanCards({ pr, t, wide }: { pr: Pricing; t: Tr; wide?: boolean }) {
  const ar = t.lang === "ar";
  const money = ar ? "جنيه" : "EGP";
  return (
    <ul className={"grid gap-5 " + (wide ? "md:grid-cols-3" : "mx-auto max-w-6xl md:grid-cols-3")}>
      {SITE_PLANS.map((p: SitePlan) => {
        const c = pr.plans[p];
        const f = c.featured;
        const mute = f ? "text-white/70" : "text-muted";
        return (
          <li key={p} className={"flex flex-col rounded-3xl border p-6 sm:p-7 " + (f ? "border-transparent bg-ink text-white shadow-ws" : "border-line bg-surface text-ink shadow-ws-sm")}>
            <h3 className="text-lg font-semibold">{t(PLAN_LIMITS[p].label)}</h3>
            <p className={"mt-2 text-sm " + mute}>{t(c.note)}</p>
            <p className="mt-6 flex flex-wrap items-baseline gap-2">
              <span className="ws-display text-4xl">{fmt(c.setup)}</span>
              <span className={"text-sm " + mute}>{ar ? "جنيه مرة واحدة" : "EGP, one time"}</span>
            </p>
            <p className={"mt-1 text-sm " + mute}>
              {ar ? "الاستضافة لو نشرت: " : "Hosting if you publish: "}
              <b>{fmt(c.hosting)}</b> {money}{ar ? " في الشهر" : " a month"}
            </p>
            <p className={"mt-1 text-sm font-medium " + (f ? "text-[#FF9B7F]" : "text-[#C8472C]")}>
              {sitesLabel(TIER_LIMITS[PLAN_TIER[p]].sites, ar)}
            </p>
            <ul className="mt-6 flex flex-1 flex-col gap-2.5 text-sm">
              {[
                `${t("Up to")} ${c.pages} ${t("pages")}`,
                editsLabel(TIER_LIMITS[PLAN_TIER[p]].edits, ar),
                ar ? `${TIER_LIMITS[PLAN_TIER[p]].credits} كريديت ذكاء اصطناعي في الشهر` : `${TIER_LIMITS[PLAN_TIER[p]].credits} AI credits a month`,
                ...c.features.map((x) => t(x)),
              ].map((x) => (
                <li key={x} className="flex gap-2">
                  <Check className={"mt-0.5 h-4 w-4 shrink-0 " + (f ? "text-[#FF9B7F]" : "text-success")} aria-hidden="true" />
                  <span>{x}</span>
                </li>
              ))}
              {NOT_INCLUDED(ar).map((x) => (
                <li key={x} className={"flex gap-2 " + mute}>
                  <X className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{ar ? "غير متضمن: " : "Not included: "}{x}</span>
                </li>
              ))}
            </ul>
            <Link href="/signup" className={"mt-8 inline-flex h-12 items-center justify-center rounded-xl px-5 text-sm font-semibold " + (f ? "ws-btn-grad" : "border border-line bg-white text-ink hover:bg-ink-soft")}>
              {t("Start free")}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function PricingExtras({ pr, ar }: { pr: Pricing; ar: boolean }) {
  const money = ar ? "جنيه" : "EGP";
  return (
    <div className="mt-8 grid gap-4">
      <div className="rounded-2xl border border-line bg-surface p-5 shadow-ws-sm">
        <h3 className="font-semibold">{ar ? "الباقات دي مش بتشمل" : "No plan includes"}</h3>
        <p className="mt-2 text-sm leading-relaxed text-muted">{NOT_INCLUDED(ar).join(ar ? "، " : ", ")}. {ar ? "لو محتاج حاجة منهم كلمنا من صفحة الدعم." : "Need one of these? Tell us from the support page."}</p>
      </div>
    </div>
  );
}

export function CompareTable({ pr, t }: { pr: Pricing; t: Tr }) {
  const ar = t.lang === "ar";
  const rows: [string, (c: Pricing["plans"][SitePlan]) => string][] = [
    [ar ? "رسوم التأسيس (جنيه)" : "Setup (EGP)", (c) => fmt(c.setup)],
    [ar ? "الاستضافة (جنيه في الشهر)" : "Hosting (EGP a month)", (c) => fmt(c.hosting)],
    [ar ? "الصفحات لكل موقع" : "Pages per site", (c) => String(c.pages)],
  ];
  return (
    <div className="mt-8 overflow-x-auto rounded-2xl border border-line bg-surface shadow-ws-sm" tabIndex={0} role="region" aria-label={ar ? "مقارنة الباقات" : "Plan comparison"}>
      <table className="w-full min-w-[460px] text-sm">
        <thead>
          <tr className="border-b border-line">
            <th scope="col" className="p-3 text-start font-medium text-muted">&nbsp;</th>
            {SITE_PLANS.map((p) => <th key={p} scope="col" className="p-3 text-start font-semibold">{t(PLAN_LIMITS[p].label)}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map(([label, fn]) => (
            <tr key={label} className="border-b border-line last:border-0">
              <th scope="row" className="p-3 text-start font-medium text-muted">{label}</th>
              {SITE_PLANS.map((p) => <td key={p} className="p-3 font-semibold">{fn(pr.plans[p])}</td>)}
            </tr>
          ))}
          {([
            [ar ? "مواقع جديدة في الشهر" : "New sites a month", "sites"],
            [ar ? "تعديلات بعد النشر في الشهر" : "Post-publish edits a month", "edits"],
            [ar ? "كريديت ذكاء اصطناعي في الشهر" : "AI credits a month", "credits"],
          ] as const).map(([label, key]) => (
            <tr key={key} className="border-b border-line last:border-0">
              <th scope="row" className="p-3 text-start font-medium text-muted">{label}</th>
              {SITE_PLANS.map((p) => <td key={p} className="p-3 font-semibold">{TIER_LIMITS[PLAN_TIER[p]][key] ?? (ar ? "بلا حد" : "Unlimited")}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
