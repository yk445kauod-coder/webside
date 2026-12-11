import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { getDb } from "@/lib/db/runtime";
import { Badge } from "@/components/ui/badge";
import { NewTicketForm } from "@/components/site/support-forms";
import { KIND_LABEL, STATUS_LABEL, isKind } from "@/lib/support";
import { listTickets } from "@/lib/support-db";
import { formatDateTime } from "@/lib/utils";

export const metadata: Metadata = { title: "الدعم والشكاوى" };

const tone = { open: "warning", in_progress: "copper", resolved: "success" } as const;

export default async function SupportPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  const q = await searchParams;
  const tickets = await listTickets(await getDb(), { userId: user.id });
  return (
    <div dir="rtl">
      <div className="mb-8">
        <h1 className="ws-h1">الدعم والشكاوى</h1>
        <p className="mt-1 max-w-xl text-muted">كلّم فريق WebSide مباشرة: شكوى، مشكلة في الذكاء الاصطناعي، اقتراح أو سؤال. بنرد عليك هنا.</p>
      </div>
      <div className="grid gap-8 lg:grid-cols-2">
        <section aria-labelledby="new-ticket">
          <h2 id="new-ticket" className="mb-3 text-lg font-semibold text-ink">رسالة جديدة</h2>
          <NewTicketForm kind={isKind(q.kind) ? q.kind : "question"} subject={q.subject?.slice(0, 120) ?? ""} context={q.ctx?.slice(0, 600) ?? ""} />
        </section>
        <section aria-labelledby="my-tickets">
          <h2 id="my-tickets" className="mb-3 text-lg font-semibold text-ink">رسايلك</h2>
          {tickets.length === 0 ? (
            <p className="rounded-xl border border-dashed border-line bg-surface px-4 py-8 text-sm text-muted">لسه ما بعتّش حاجة.</p>
          ) : (
            <ul className="space-y-2">
              {tickets.map((t) => (
                <li key={t.id}>
                  <Link href={`/dashboard/support/${t.id}`} className="block rounded-2xl border border-line bg-surface px-4 py-3 transition-colors hover:border-ink/30">
                    <span className="flex items-center justify-between gap-3">
                      <span className="truncate font-medium text-ink" dir="auto">{t.subject}</span>
                      <Badge tone={tone[t.status]}>{STATUS_LABEL[t.status]}</Badge>
                    </span>
                    <span className="mt-1 block text-xs text-muted">{KIND_LABEL[t.kind] ?? t.kind} · {formatDateTime(t.updated_at)} · {t.messages ?? 1} رسالة</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
