import { hostingPercent } from "@/lib/pricing";
import type { Metadata } from "next";
import Link from "next/link";
import { getT } from "@/lib/lang";
import { Check } from "lucide-react";
import { PageShell } from "@/components/marketing/legal-shell";
import { loadPricing } from "@/lib/platform";
import { PLAN_LIMITS, SITE_PLANS } from "@/lib/limits";

export const metadata: Metadata = {
  title: "Pricing",
  description: "Two simple WebSide plans: a menu site and a dynamic site, paid once in EGP. Hosting is optional.",
  alternates: { canonical: "/pricing" },
};
export const dynamic = "force-dynamic";

export default async function PricingPage() {
  const pr = await loadPricing();
  const t = await getT();
  return (
    <PageShell wide title={t("Pricing")} intro={`${t("Pay once to unlock building and export. Hosting is optional.")} ${t("Custom domain")} +${pr.domainFee} ${t("EGP")}, ${t("moving an existing site")} +${pr.migrationFee} ${t("EGP")}.`}>
      <ul className="grid gap-5 md:grid-cols-3">
        {SITE_PLANS.map((p) => {
          const c = pr.plans[p];
          return (
            <li key={p} className={"flex flex-col rounded-3xl border p-7 " + (c.featured ? "border-transparent bg-ink text-white" : "border-line bg-surface")}>
              <h2 className="text-lg font-semibold">{t(PLAN_LIMITS[p].label)}</h2>
              <p className={"mt-2 text-sm " + (c.featured ? "text-white/70" : "text-muted")}>{t(c.note)}</p>
              <p className="mt-6 flex items-baseline gap-2">
                {c.from ? <span className="text-sm">{t("from")}</span> : null}
                <span className="ws-display text-4xl">{c.setup.toLocaleString("en-US")}</span>
                <span className="text-sm opacity-70">{t("EGP setup")}</span>
              </p>
              <p className="mt-1 text-sm opacity-70">{t("Hosting only if you publish:")} {hostingPercent(c)}% {t("of the plan a month")} ({t("exact amount shown at payment")}). {t("Up to")} {c.sites} {t("sites")}.</p>
              <ul className="mt-6 flex flex-1 flex-col gap-2.5 text-sm">
                {[`${t("Up to")} ${c.pages} ${t("pages")}`, `${t("Up to")} ${c.menuItemsPerPage} ${t("menu items per page")}`, ...c.features.map((x) => t(x))].map((f) => (
                  <li key={f} className="flex gap-2">
                    <Check className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
              <Link href="/signup" className={"mt-8 inline-flex h-12 items-center justify-center rounded-xl px-5 text-sm font-semibold " + (c.featured ? "ws-btn-grad" : "border border-line bg-white text-ink")}>
                {t("Start free")}
              </Link>
            </li>
          );
        })}
      </ul>
      {pr.annualFreeMonths > 0 ? <p className="mt-6 text-sm text-muted">{t("Pay for a year of hosting upfront and get")} {pr.annualFreeMonths} {t("months free.")}</p> : null}
    </PageShell>
  );
}
