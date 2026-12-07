import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { getDb } from "@/lib/db/runtime";
import { loadIntegrations } from "@/lib/site-integrations";
import { AiGatewayCard } from "@/components/site/ai-gateway-card";
import { secretsConfigured } from "@/lib/secrets";
import { VaultPanel } from "@/components/site/vault-panel";
import { IntegrationsForm } from "@/components/site/integrations-form";

export const metadata: Metadata = { title: "التكاملات" };
export const dynamic = "force-dynamic";

export default async function IntegrationsPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const user = await getSessionUser();
  if (!user) redirect("/login");
  const db = await getDb();
  const site = (await db.all("SELECT id, name, plan FROM sites WHERE slug = ? AND owner_id = ?", [slug, user.id]))[0];
  if (!site) notFound();
  const records = site.plan === "dynamic" ? await db.all("SELECT collection, data, created_at FROM site_records WHERE site_id = ? AND substr(collection, 1, 1) <> '_' ORDER BY created_at DESC LIMIT 50", [String(site.id)]) : [];
  const items = site.plan === "dynamic" ? await loadIntegrations(db, String(site.id)) : [];
  return (
    <div dir="rtl" className="mx-auto max-w-3xl">
      <Link href={`/dashboard/sites/${slug}`} className="text-sm text-muted hover:underline">← رجوع للمحرر</Link>
      <h1 className="mt-1 text-2xl font-bold">تكاملات {String(site.name)}</h1>
      {site.plan !== "dynamic" ? (
        <p className="mt-6 rounded-xl border border-line bg-white p-6 text-muted">التكاملات (قواعد البيانات وتسجيل الدخول وتخزين الملفات) متاحة في باقة <b>الكتالوج الديناميك</b>. رقّي الباقة من صفحة الاشتراك.</p>
      ) : (
        <>
          <p className="mt-2 text-sm text-muted">الموقع المنشور صفحات ثابتة، فكل اللي بتدخله هنا بيظهر لأي زائر. أدخل المفاتيح العامة بس. مفاتيح قواعد البيانات والتخزين هنا لازم تكون عامة. توكن Neon AI Gateway بيتخزن مشفّر على السيرفر والموقع بيستعمله عن طريق بروكسي. توكن GitHub في الخزنة الخاصة، مشفّر في متصفحك بس.</p>
          <div className="mt-6"><VaultPanel slug={slug} /></div>
          <div className="mt-4"><AiGatewayCard slug={slug} active={items.some((i) => i.provider === "ai" && i.enabled)} ready={secretsConfigured()} /></div>
          <section className="mt-4 rounded-2xl border border-line bg-white p-4">
            <h2 className="font-semibold">البيانات المجمّعة (آخر 50)</h2>
            {records.length ? (
              <ul className="mt-3 grid gap-2 text-sm">
                {records.map((r, i) => (
                  <li key={i} className="rounded-xl border border-line p-3">
                    <b>{String(r.collection)}</b> <span className="text-xs text-muted">{String(r.created_at).slice(0, 16).replace("T", " ")}</span>
                    <p dir="auto" className="mt-1 break-words">
                      {Object.entries(JSON.parse(String(r.data)) as Record<string, unknown>).map(([k, v]) => `${k}: ${String(v)}`).join(" • ")}
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-sm text-muted">لسه مفيش بيانات. أي نموذج بيانات في موقعك المنشور بيوصل هنا.</p>
            )}
          </section>
          <IntegrationsForm slug={slug} initial={items} />
        </>
      )}
    </div>
  );
}
