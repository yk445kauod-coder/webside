import type { Metadata } from "next";
import Link from "next/link";
import { getDb } from "@/lib/db/runtime";
import { Badge } from "@/components/ui/badge";
import { KIND_LABEL, STATUS_LABEL, TICKET_STATUSES } from "@/lib/support";
import { listTickets } from "@/lib/support-db";
import { formatDateTime } from "@/lib/utils";

export const metadata: Metadata = { title: "Support · SUDO" };

const tone = { open: "warning", in_progress: "copper", resolved: "success" } as const;

export default async function SudoSupportPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status } = await searchParams;
  const tickets = await listTickets(await getDb(), { status });
  return (
    <div>
      <div className="mb-6">
        <h1 className="ws-h1">Support inbox</h1>
        <p className="mt-1 text-muted">Complaints, AI problems, bugs, questions and ideas from customers.</p>
      </div>
      <nav aria-label="Status filter" className="mb-4 flex flex-wrap gap-2 text-sm">
        <Link href="/sudo/support" className={`rounded-full border px-3 py-1.5 ${!status ? "border-ink bg-ink text-white" : "border-line text-ink"}`}>All</Link>
        {TICKET_STATUSES.map((s) => (
          <Link key={s} href={`/sudo/support?status=${s}`} className={`rounded-full border px-3 py-1.5 ${status === s ? "border-ink bg-ink text-white" : "border-line text-ink"}`}>{STATUS_LABEL[s]}</Link>
        ))}
      </nav>
      {tickets.length === 0 ? (
        <p className="rounded-xl border border-dashed border-line bg-surface px-4 py-8 text-sm text-muted">Nothing here.</p>
      ) : (
        <ul className="space-y-2">
          {tickets.map((t) => (
            <li key={t.id}>
              <Link href={`/sudo/support/${t.id}`} className="block rounded-2xl border border-line bg-surface px-4 py-3 hover:border-ink/30">
                <span className="flex items-center justify-between gap-3">
                  <span className="truncate font-medium text-ink" dir="auto">{t.subject}</span>
                  <Badge tone={tone[t.status]}>{STATUS_LABEL[t.status]}</Badge>
                </span>
                <span className="mt-1 block text-xs text-muted">{KIND_LABEL[t.kind] ?? t.kind} · {t.email} · {formatDateTime(t.updated_at)} · {t.messages ?? 1} msg</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
