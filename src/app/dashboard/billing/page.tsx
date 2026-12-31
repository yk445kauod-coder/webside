import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getSessionUser } from "@/lib/auth";
import { SiteBilling, type BillingSite } from "@/components/site/site-billing";
import type { SubRow } from "@/lib/billing";
import { planOf } from "@/lib/limits";
import { loadPricing, loadMethods } from "@/lib/platform";
import { getDb } from "@/lib/db/runtime";
import { accountUsage } from "@/lib/account-plans";
import { listOrders } from "@/lib/account-orders";
import { PackageCheckout } from "@/components/site/package-checkout";

export const metadata: Metadata = { title: "الاشتراكات" };

export default async function BillingPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  const supabase = await createClient();
  const [pricing, methods, { data: sites }, { data: subs }, { data: cfg }] = await Promise.all([
    loadPricing(),
    loadMethods(),
    supabase.from("sites").select("id, name, slug, plan").eq("owner_id", user.id).order("created_at", { ascending: false }),
    supabase.from("subscriptions").select("*").order("created_at", { ascending: false }),
    supabase.from("settings").select("key, value").in("key", ["billing_enforced"]),
  ]);
  const get = (k: string) => cfg?.find((r: { key: string }) => r.key === k)?.value;
  const usage = await accountUsage(await getDb(), user.id);
  const meters: [string, number, number | null][] = [
    ["مواقع جديدة", usage.sites, usage.limits.sites],
    ["تعديلات بعد النشر", usage.edits, usage.limits.edits],
    ["كريديت الذكاء الاصطناعي", usage.credits, usage.limits.credits],
  ];
  const enabled = methods.filter((m) => m.enabled);
  const orders = await listOrders(await getDb(), user.id);
  const rows = ((sites ?? []) as Omit<BillingSite, "subs">[]).map((s) => ({
    ...s,
    plan: planOf(s.plan),
    subs: ((subs ?? []) as SubRow[]).filter((x) => x.site_id === s.id).map((x) => ({ ...x, plan: planOf(x.plan) })),
  }));

  return (
    <div dir="rtl">
      <div className="mb-8">
        <h1 className="ws-h1">الاشتراكات</h1>
        <p className="mt-1 max-w-xl text-muted">
          {get("billing_enforced") === true ? "النشر محتاج اشتراك فعّال لكل موقع." : "النشر حالياً مجاني في فترة التجربة، والاشتراك بيدّيك باقة أكبر."}
        </p>
      </div>
      <section aria-label="استهلاك الشهر" className="mb-6 grid max-w-2xl gap-3 sm:grid-cols-3">
        {meters.map(([label, used, limit]) => (
          <div key={label} className="rounded-xl border border-line bg-surface p-4">
            <p className="text-sm text-muted">{label}</p>
            <p className="mt-1 text-lg font-semibold">{limit === null ? `${used} / بلا حد` : `${used} / ${limit}`}</p>
            {limit === null ? null : <progress className="mt-2 h-2 w-full" value={Math.min(used, limit)} max={limit} aria-label={label} />}
          </div>
        ))}
      </section>
      <PackageCheckout pricing={pricing} methods={enabled} orders={orders} />
      {rows.length === 0 ? (
        <p className="rounded-xl border border-dashed border-line bg-surface px-4 py-8 text-sm text-muted">اعمل موقع الأول وبعدها اشترك.</p>
      ) : (
        <div className="flex max-w-2xl flex-col gap-5">
          {rows.map((s) => (
            <SiteBilling key={s.id} site={s} pricing={pricing} methods={enabled} />
          ))}
        </div>
      )}
    </div>
  );
}
