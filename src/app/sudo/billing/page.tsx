import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
import { ReviewButtons, EnforceToggle } from "@/components/site/sudo-billing";
import { PLAN_LIMITS, planOf } from "@/lib/limits";
import { daysLeft, isLive, type SubRow } from "@/lib/billing";
import { formatDate, formatDateTime } from "@/lib/utils";
import { getDb } from "@/lib/db/runtime";
import { decideOrder } from "./order-actions";

export const metadata: Metadata = { title: "Billing · SUDO" };

export default async function SudoBillingPage() {
  const supabase = await createClient();
  const [{ data: subs }, { data: sites }, { data: profiles }, { data: cfg }] = await Promise.all([
    supabase.from("subscriptions").select("*").order("created_at", { ascending: false }).limit(300),
    supabase.from("sites").select("id, name, slug, owner_id"),
    supabase.from("profiles").select("id, email"),
    supabase.from("settings").select("key, value").eq("key", "billing_enforced"),
  ]);
  const rows = ((subs ?? []) as SubRow[]).map((r) => ({ ...r, plan: planOf(r.plan) }));
  const siteBy = new Map(((sites ?? []) as { id: string; name: string; slug: string; owner_id: string }[]).map((s) => [s.id, s]));
  const emailBy = new Map(((profiles ?? []) as { id: string; email: string }[]).map((p) => [p.id, p.email]));
  const who = (siteId: string) => {
    const s = siteBy.get(siteId);
    return s ? `${s.name} · ${emailBy.get(s.owner_id) ?? "?"}` : siteId.slice(0, 8);
  };
  const pending = rows.filter((r) => r.status === "pending").reverse();
  const live = rows.filter((r) => isLive(r));
  const soon = live.filter((r) => daysLeft(r) <= 5);
  const mrr = live.reduce((n, r) => n + r.amount_egp, 0);
  const enforced = cfg?.[0]?.value === true;
  const orders = await (await getDb()).all("SELECT o.id, o.plan, o.amount_egp, o.reference, u.email FROM account_orders o JOIN users u ON u.id = o.user_id WHERE o.status = 'pending' ORDER BY o.created_at", []);

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="ws-h1">Billing</h1>
        <p className="mt-1 max-w-xl text-muted">Manual payments: check the InstaPay transfer, then approve to start the 30-day period.</p>
      </div>
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Pending" value={pending.length} />
        <Stat label="Active" value={live.length} />
        <Stat label="Ending ≤5 days" value={soon.length} />
        <Stat label="Monthly revenue (EGP)" value={mrr} />
      </dl>
      <EnforceToggle on={enforced} />

      {orders.length ? (
        <section>
          <h2 className="ws-h2 mb-3">Account packages waiting</h2>
          <ul className="flex flex-col gap-3">
            {orders.map((o) => (
              <li key={String(o.id)} className="rounded-2xl border border-line bg-surface p-4">
                <p className="font-medium">{String(o.email)} · {String(o.plan)} · {String(o.amount_egp)} EGP</p>
                <p className="text-sm text-muted">Reference: {String(o.reference)}</p>
                <form action={decideOrder} className="mt-3 flex gap-2">
                  <input type="hidden" name="id" value={String(o.id)} />
                  <button name="decision" value="approve" className="h-11 rounded-xl border border-line px-4 text-sm font-semibold">Approve</button>
                  <button name="decision" value="reject" className="h-11 rounded-xl border border-line px-4 text-sm text-danger">Reject</button>
                </form>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section>
        <h2 className="ws-h2 mb-3">Waiting for review</h2>
        {pending.length === 0 ? (
          <p className="rounded-xl border border-dashed border-line bg-surface px-4 py-6 text-sm text-muted">Nothing waiting.</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {pending.map((r) => (
              <li key={r.id} className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-medium">{who(r.site_id)}</p>
                  <Badge tone="warning">{PLAN_LIMITS[r.plan].label} · {r.amount_egp} EGP</Badge>
                </div>
                <p className="text-sm text-muted">
                  Reference: <span className="font-mono text-ink">{r.payment_reference}</span> · {formatDateTime(r.created_at)}
                </p>
                <ReviewButtons id={r.id} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className="ws-h2 mb-3">Active subscriptions</h2>
        {live.length === 0 ? (
          <p className="rounded-xl border border-dashed border-line bg-surface px-4 py-6 text-sm text-muted">No active subscriptions.</p>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-line bg-surface">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line bg-canvas text-left text-xs uppercase tracking-wider text-muted">
                  <th className="px-4 py-3 font-medium">Site</th>
                  <th className="px-4 py-3 font-medium">Plan</th>
                  <th className="px-4 py-3 font-medium">Ends</th>
                  <th className="px-4 py-3 font-medium">Left</th>
                </tr>
              </thead>
              <tbody>
                {live.map((r) => (
                  <tr key={r.id} className="border-b border-line last:border-b-0">
                    <td className="px-4 py-2.5">{who(r.site_id)}</td>
                    <td className="px-4 py-2.5">{PLAN_LIMITS[r.plan].label}</td>
                    <td className="whitespace-nowrap px-4 py-2.5 text-muted">{formatDate(r.period_end as string)}</td>
                    <td className="px-4 py-2.5"><Badge tone={daysLeft(r) <= 5 ? "warning" : "success"}>{daysLeft(r)}d</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-line bg-surface px-4 py-2.5">
      <dd className="text-2xl font-semibold tracking-tight text-ink">{value}</dd>
      <dt className="text-xs font-medium uppercase tracking-wider text-muted">{label}</dt>
    </div>
  );
}
