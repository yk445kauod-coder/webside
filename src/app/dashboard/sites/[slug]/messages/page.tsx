import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { getDb } from "@/lib/db/runtime";

export const metadata: Metadata = { title: "الرسائل" };
export const dynamic = "force-dynamic";

export default async function MessagesPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const user = await getSessionUser();
  if (!user) redirect("/login");
  const db = await getDb();
  const site = (await db.all("SELECT id, name FROM sites WHERE slug = ? AND owner_id = ?", [slug, user.id]))[0];
  if (!site) notFound();
  const rows = await db.all("SELECT id, data, created_at FROM form_messages WHERE site_id = ? ORDER BY created_at DESC LIMIT 200", [String(site.id)]);
  await db.run("UPDATE form_messages SET read_at = ? WHERE site_id = ? AND read_at IS NULL", [new Date().toISOString(), String(site.id)]);

  return (
    <div dir="rtl" className="mx-auto max-w-3xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href={`/dashboard/sites/${slug}`} className="text-sm text-muted hover:underline">← رجوع للمحرر</Link>
          <h1 className="mt-1 text-2xl font-bold">رسائل {String(site.name)}</h1>
        </div>
        {rows.length ? <a href={`/api/forms/${slug}/export`} className="inline-flex min-h-11 items-center rounded-xl bg-ink px-4 text-sm font-medium text-canvas">تصدير CSV</a> : null}
      </div>
      {rows.length === 0 ? (
        <p className="mt-8 rounded-xl border border-line bg-white p-6 text-center text-muted">لسه مفيش رسائل. أي حد يملا فورم الاتصال أو الحجز في موقعك المنشور هتلاقي رسالته هنا.</p>
      ) : (
        <ul className="mt-6 space-y-3">
          {rows.map((r) => {
            const d = JSON.parse(String(r.data)) as Record<string, string>;
            return (
              <li key={String(r.id)} className="rounded-xl border border-line bg-white p-4">
                <p className="text-xs text-muted" dir="ltr">{new Date(String(r.created_at)).toLocaleString("ar-EG")}</p>
                <dl className="mt-2 grid gap-1 text-sm">
                  {Object.entries(d).map(([k, v]) => (
                    <div key={k} className="flex gap-2">
                      <dt className="shrink-0 font-semibold">{k}:</dt>
                      <dd className="min-w-0 whitespace-pre-wrap break-words" dir="auto">{v}</dd>
                    </div>
                  ))}
                </dl>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
