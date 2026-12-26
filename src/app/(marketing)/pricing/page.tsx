import { PlanCards, PricingExtras, CompareTable } from "@/components/marketing/pricing-parts";
import type { Metadata } from "next";
import { getT } from "@/lib/lang";
import { PageShell } from "@/components/marketing/legal-shell";
import { loadPricing } from "@/lib/platform";

export const metadata: Metadata = {
  title: "Pricing",
  description: "WebSide plans in EGP: Menu 699, Dynamic Catalog 2000, Agency 9999. Paid once, plus a fixed monthly hosting fee if you publish.",
  alternates: { canonical: "/pricing" },
};
export const dynamic = "force-dynamic";

export default async function PricingPage() {
  const pr = await loadPricing();
  const t = await getT();
  return (
    <PageShell wide title={t("Pricing")} intro={`${t("Pay once to unlock building and export. Hosting is optional.")}  ${t("moving an existing site")} +${pr.migrationFee} ${t("EGP")}.`}>
      <PlanCards pr={pr} t={t} wide />
      <PricingExtras pr={pr} ar={t.lang === "ar"} />
      <CompareTable pr={pr} t={t} />
      {pr.annualFreeMonths > 0 ? <p className="mt-6 text-sm text-muted">{t("Pay for a year of hosting upfront and get")} {pr.annualFreeMonths} {t("months free.")}</p> : null}
    </PageShell>
  );
}
