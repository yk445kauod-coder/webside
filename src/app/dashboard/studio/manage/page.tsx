import type { Metadata } from "next";
import Link from "next/link";
import { getSessionUser } from "@/lib/auth";
import { getDb } from "@/lib/db/runtime";
import { listStudioOrders, menuText, siteByOwner } from "@/lib/studio-site";
import { formatDateTime } from "@/lib/utils";
import { saveMenu, setOrderStatus } from "../actions";

export const metadata: Metadata = { title: "Menu and orders" };

const STATUS: Record<string, string> = { new: "جديد", preparing: "بيتحضّر", done: "اتسلّم", cancelled: "ملغي" };

export default async function ManagePage() {
  const user = await getSessionUser();
  if (!user) return null;
  const db = await getDb();
  const site = await siteByOwner(db, user.id);
  if (!site) return <p className="text-muted">انشر موقعك من <Link href="/dashboard/studio" className="underline">الاستوديو</Link> الأول.</p>;
  const orders = await listStudioOrders(db, user.id);
  return (
    <div className="flex max-w-2xl flex-col gap-8">
      <p className="text-sm">موقعك: <a href={`/c/${site.slug}`} target="_blank" rel="noreferrer" className="font-semibold underline" dir="ltr">/c/{site.slug}</a></p>

      <form action={saveMenu} className="flex flex-col gap-3">
        <h2 className="ws-h2">المنيو</h2>
        <p className="text-sm text-muted">صنف في كل سطر: القسم | الاسم | السعر. امسح السطر لو الصنف خلص.</p>
        <textarea name="menu" rows={12} defaultValue={menuText(site.menu)} placeholder="قهوة | كابتشينو | 55" className="rounded-xl border border-line p-3 text-base" />
        <input name="phone" inputMode="tel" defaultValue={site.phone} placeholder="واتساب بكود الدولة: 2010..." aria-label="رقم الواتساب" className="min-h-11 rounded-xl border border-line px-3 text-base" />
        <button className="min-h-11 self-start rounded-xl border border-line px-4 text-sm font-semibold">احفظ</button>
      </form>

      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 className="ws-h2">الطلبات</h2>
          <a href="/dashboard/studio/manage" className="text-sm underline">حدّث</a>
        </div>
        {orders.length === 0 ? <p className="text-sm text-muted">لسه مفيش طلبات.</p> : null}
        {orders.map((o) => (
          <article key={o.id} className="rounded-2xl border border-line bg-surface p-4">
            <p className="font-semibold">{o.contact} · {o.total} جنيه</p>
            <p className="text-sm text-muted">{formatDateTime(o.created_at)} · {STATUS[o.status]}</p>
            <ul className="my-2 text-sm">{o.items.map((i) => <li key={i.name}>{i.qty} × {i.name}</li>)}</ul>
            <form action={setOrderStatus} className="flex flex-wrap gap-2">
              <input type="hidden" name="id" value={o.id} />
              {Object.entries(STATUS).filter(([k]) => k !== o.status).map(([k, label]) => (
                <button key={k} name="status" value={k} className="min-h-11 rounded-xl border border-line px-3 text-sm">{label}</button>
              ))}
            </form>
          </article>
        ))}
      </section>
    </div>
  );
}
