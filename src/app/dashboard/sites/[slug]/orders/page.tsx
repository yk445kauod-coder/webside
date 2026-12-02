import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { getDb } from "@/lib/db/runtime";
import { ORDER_STATUSES, type OrderLine } from "@/lib/orders";
import { setOrderStatus } from "./actions";

export const metadata: Metadata = { title: "الطلبات" };
export const dynamic = "force-dynamic";

const LABEL: Record<string, string> = { new: "جديد", ready: "اتجهّز", done: "اتسلّم", cancelled: "ملغي" };

export default async function OrdersPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const user = await getSessionUser();
  if (!user) redirect("/login");
  const db = await getDb();
  const site = (await db.all("SELECT id, name FROM sites WHERE slug = ? AND owner_id = ?", [slug, user.id]))[0];
  if (!site) notFound();
  const rows = await db.all("SELECT * FROM orders WHERE site_id = ? ORDER BY created_at DESC LIMIT 200", [String(site.id)]);

  return (
    <div dir="rtl" className="mx-auto max-w-3xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href={`/dashboard/sites/${slug}`} className="text-sm text-muted hover:underline">← رجوع للمحرر</Link>
          <h1 className="mt-1 text-2xl font-bold">طلبات {String(site.name)}</h1>
        </div>
        {rows.length ? <a href={`/api/orders/${slug}/export`} className="inline-flex min-h-11 items-center rounded-xl bg-ink px-4 text-sm font-medium text-canvas">تصدير CSV</a> : null}
      </div>
      {rows.length === 0 ? (
        <p className="mt-8 rounded-xl border border-line bg-white p-6 text-center text-muted">لسه مفيش طلبات. فعّل &quot;الطلب أونلاين&quot; من تبويب المنيو في المحرر، وانشر الموقع، وهتظهر الطلبات هنا.</p>
      ) : (
        <ul className="mt-6 space-y-3">
          {rows.map((r) => {
            const items = JSON.parse(String(r.items)) as OrderLine[];
            const id = String(r.id);
            return (
              <li key={id} className="rounded-xl border border-line bg-white p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold">{String(r.customer)} · <span dir="ltr">{String(r.phone)}</span></p>
                  <span className="rounded-full bg-orange/10 px-3 py-1 text-xs font-semibold">{LABEL[String(r.status)] ?? String(r.status)}</span>
                </div>
                <p className="text-xs text-muted" dir="ltr">{new Date(String(r.created_at)).toLocaleString("ar-EG")}</p>
                <ul className="mt-2 text-sm">
                  {items.map((l, i) => (
                    <li key={i}>{l.q} × {l.n} <span className="text-muted">({l.p})</span></li>
                  ))}
                </ul>
                <p className="mt-1 text-sm font-bold">الإجمالي: {String(r.total)}</p>
                {r.address ? <p className="mt-1 text-sm">العنوان: {String(r.address)}</p> : null}
                {r.note ? <p className="mt-1 whitespace-pre-wrap text-sm">ملاحظات: {String(r.note)}</p> : null}
                <div className="mt-3 flex flex-wrap gap-2">
                  {ORDER_STATUSES.filter((st) => st !== r.status).map((st) => (
                    <form key={st} action={setOrderStatus.bind(null, slug, id, st)}>
                      <button className="min-h-11 rounded-lg border border-line px-3 text-sm hover:bg-canvas">{LABEL[st]}</button>
                    </form>
                  ))}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
