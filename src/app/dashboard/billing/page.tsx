import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getSessionUser } from "@/lib/auth";
import { SiteBilling, type BillingSite } from "@/components/site/site-billing";
import type { SubRow } from "@/lib/billing";
import type { SitePlan } from "@/lib/limits";

export const metadata: Metadata = { title: "الاشتراكات" };

export default async function BillingPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  const supabase = await createClient();
  const [{ data: sites }, { data: subs }, { data: cfg }] = await Promise.all([
    supabase.from("sites").select("id, name, slug, plan").eq("owner_id", user.id).order("created_at", { ascending: false }),
    supabase.from("subscriptions").select("*").order("created_at", { ascending: false }),
    supabase.from("settings").select("key, value").in("key", ["instapay_link", "payment_accounts", "billing_enforced"]),
  ]);
  const get = (k: string) => cfg?.find((r: { key: string }) => r.key === k)?.value;
  const acc = get("payment_accounts") as Record<string, string> | undefined;
  const instapay = (typeof acc?.instapay === "string" && acc.instapay) || (typeof get("instapay_link") === "string" ? (get("instapay_link") as string) : "");
  const rows = ((sites ?? []) as Omit<BillingSite, "subs">[]).map((s) => ({
    ...s,
    plan: s.plan as SitePlan,
    subs: ((subs ?? []) as SubRow[]).filter((x) => x.site_id === s.id),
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
            <SiteBilling key={s.id} site={s} instapay={instapay} />
          ))}
        </div>
      )}
    </div>
  );
}
