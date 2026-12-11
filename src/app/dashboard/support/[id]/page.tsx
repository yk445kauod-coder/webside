import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { getDb } from "@/lib/db/runtime";
import { uuidSchema } from "@/lib/schemas";
import { Badge } from "@/components/ui/badge";
import { ReplyForm } from "@/components/site/support-forms";
import { TicketThread } from "@/components/site/ticket-thread";
import { KIND_LABEL, STATUS_LABEL } from "@/lib/support";
import { getTicket } from "@/lib/support-db";

export const metadata: Metadata = { title: "رسالة دعم" };

export default async function TicketPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  const { id } = await params;
  if (!uuidSchema.safeParse(id).success) notFound();
  const found = await getTicket(await getDb(), id, user.id);
  if (!found) notFound();
  const { ticket, messages } = found;
  return (
    <div dir="rtl" className="mx-auto max-w-2xl">
      <Link href="/dashboard/support" className="mb-4 inline-block text-sm text-muted hover:text-ink">← كل الرسايل</Link>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="ws-h1 !text-2xl" dir="auto">{ticket.subject}</h1>
        <Badge tone={ticket.status === "resolved" ? "success" : ticket.status === "in_progress" ? "copper" : "warning"}>{STATUS_LABEL[ticket.status]}</Badge>
      </div>
      <p className="mb-4 text-xs text-muted">{KIND_LABEL[ticket.kind] ?? ticket.kind}</p>
      <TicketThread messages={messages} />
      <div className="mt-6">
        <ReplyForm ticketId={ticket.id} />
      </div>
    </div>
  );
}
