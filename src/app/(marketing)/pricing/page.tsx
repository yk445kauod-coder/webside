import { hostingPercent } from "@/lib/pricing";
import type { Metadata } from "next";
import Link from "next/link";
import { Check } from "lucide-react";
import { PageShell } from "@/components/marketing/legal-shell";
import { loadPricing } from "@/lib/platform";
import { PLAN_LIMITS, SITE_PLANS } from "@/lib/limits";

export const metadata: Metadata = { title: "Pricing · WebSide" };
export const dynamic = "force-dynamic";

export default async function PricingPage() {
  const pr = await loadPricing();
  return (
    <PageShell wide title="Pricing" intro={`Build free. Pay when you go live. Custom domain +${pr.domainFee} EGP, moving an existing site +${pr.migrationFee} EGP, a later edit request ${pr.editFee} EGP.`}>
      <ul className="grid gap-5 md:grid-cols-3">
        {SITE_PLANS.map((p) => {
          const c = pr.plans[p];
          return (
            <li key={p} className={"flex flex-col rounded-3xl border p-7 " + (c.featured ? "border-transparent bg-ink text-white" : "border-line bg-surface")}>
              <h2 className="text-lg font-semibold">{PLAN_LIMITS[p].label}</h2>
              <p className={"mt-2 text-sm " + (c.featured ? "text-white/70" : "text-muted")}>{c.note}</p>
              <p className="mt-6 flex items-baseline gap-2">
                {c.from ? <span className="text-sm">from</span> : null}
                <span className="ws-display text-4xl">{c.setup.toLocaleString("en-US")}</span>
                <span className="text-sm opacity-70">EGP setup</span>
              </p>
              <p className="mt-1 text-sm opacity-70">Paid once. Hosting only if you publish: {hostingPercent(c)}% of the plan a month (exact amount shown at payment). Up to {c.sites} sites.</p>
              <ul className="mt-6 flex flex-1 flex-col gap-2.5 text-sm">
                {[`Up to ${c.pages} pages`, `Up to ${c.menuItemsPerPage} menu items per page`, ...c.features].map((f) => (
                  <li key={f} className="flex gap-2">
                    <Check className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
              <Link href="/signup" className={"mt-8 inline-flex h-12 items-center justify-center rounded-xl px-5 text-sm font-semibold " + (c.featured ? "ws-btn-grad" : "border border-line bg-white text-ink")}>
                Start free
              </Link>
            </li>
          );
        })}
      </ul>
      {pr.annualFreeMonths > 0 ? <p className="mt-6 text-sm text-muted">Pay for a year upfront and get {pr.annualFreeMonths} months free.</p> : null}
    </PageShell>
  );
}
