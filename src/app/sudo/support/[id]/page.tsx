import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getDb } from "@/lib/db/runtime";
import { uuidSchema } from "@/lib/schemas";
import { ReplyForm, StatusSelect } from "@/components/site/support-forms";
import { TicketThread } from "@/components/site/ticket-thread";
import { KIND_LABEL } from "@/lib/support";
import { getTicket } from "@/lib/support-db";

export const metadata: Metadata = { title: "Ticket · SUDO" };

export default async function SudoTicketPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!uuidSchema.safeParse(id).success) notFound();
  const found = await getTicket(await getDb(), id);
  if (!found) notFound();
  const { ticket, messages } = found;
  return (
    <div className="mx-auto max-w-3xl">
      <Link href="/sudo/support" className="mb-4 inline-block text-sm text-muted hover:text-ink">← Inbox</Link>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
        <h1 className="ws-h1 !text-2xl" dir="auto">{ticket.subject}</h1>
        <StatusSelect ticketId={ticket.id} status={ticket.status} />
      </div>
      <p className="mb-4 text-xs text-muted">{KIND_LABEL[ticket.kind] ?? ticket.kind} · {ticket.email}</p>
      {ticket.context ? <p className="mb-4 whitespace-pre-wrap break-words rounded-lg bg-canvas px-3 py-2 font-mono text-xs text-muted" dir="ltr">{ticket.context}</p> : null}
      <TicketThread messages={messages} />
      <div className="mt-6" dir="rtl">
        <ReplyForm ticketId={ticket.id} team />
      </div>
    </div>
  );
}
