import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getSessionUser } from "@/lib/auth";
import { SiteBilling, type BillingSite } from "@/components/site/site-billing";
import type { SubRow } from "@/lib/billing";
import { planOf } from "@/lib/limits";
import { loadPricing, loadMethods } from "@/lib/platform";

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
  const enabled = methods.filter((m) => m.enabled);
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
