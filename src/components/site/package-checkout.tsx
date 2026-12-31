import { requestPackage } from "@/app/dashboard/billing/order-actions";
import type { AccountOrder } from "@/lib/account-orders";
import { SITE_PLANS } from "@/lib/limits";
import type { Pricing } from "@/lib/pricing";
import type { PaymentMethod } from "@/lib/pay-config";

const NAMES = { menu: "منيو وكتالوج", dynamic: "كتالوج ديناميك", agency: "وكالة" } as const;
const STATUS = { pending: "بيتراجع", active: "اتفعّلت", rejected: "مرفوض" } as const;

export function PackageCheckout({ pricing, methods, orders }: { pricing: Pricing; methods: PaymentMethod[]; orders: AccountOrder[] }) {
  const pending = orders.find((o) => o.status === "pending");
  return (
    <section className="mb-6 flex max-w-2xl flex-col gap-3 rounded-2xl border border-line bg-surface p-5">
      <h2 className="ws-h2">باقة الحساب</h2>
      <p className="text-sm text-muted">بتتدفع مرة واحدة للحساب كله. كل موقع بعد كده بيدفع استضافته بس.</p>
      {pending ? (
        <p role="status" className="text-sm">طلبك ({NAMES[pending.plan]}) بيتراجع.</p>
      ) : (
        <form action={requestPackage} className="flex flex-col gap-3">
          <select name="plan" aria-label="الباقة" className="min-h-11 rounded-xl border border-line bg-surface px-3">
            {SITE_PLANS.map((p) => (
              <option key={p} value={p}>{NAMES[p]} - {pricing.plans[p].setup} جنيه</option>
            ))}
          </select>
          {methods.map((m) => (
            <p key={m.id} className="text-sm leading-7 text-muted">
              {m.label}: {m.account ? <span dir="ltr" className="font-mono">{m.account}</span> : null} {m.instructions}
            </p>
          ))}
          <input name="reference" required minLength={3} maxLength={200} aria-label="مرجع التحويل" placeholder="طريقة الدفع ورقم العملية" className="min-h-11 rounded-xl border border-line px-3 text-base" />
          <button className="min-h-11 self-start rounded-xl border border-line px-4 text-sm font-semibold">اطلب الباقة</button>
        </form>
      )}
      {orders.length ? (
        <ul className="divide-y divide-line text-sm">
          {orders.map((o) => (
            <li key={o.id} className="flex justify-between gap-2 py-2">
              <span>{NAMES[o.plan]} · {o.amount_egp} ج</span>
              <span>{STATUS[o.status]}</span>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
