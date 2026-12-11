"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { KIND_LABEL, LIMITS, STATUS_LABEL, TICKET_KINDS, TICKET_STATUSES, type TicketKind } from "@/lib/support";
import { openTicket, replyToTicket } from "@/app/dashboard/support/actions";
import { changeStatus, teamReply } from "@/app/sudo/support/actions";

const box = "w-full rounded-xl border border-line bg-surface px-3 py-2.5 text-sm text-ink focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-copper/30";

export function NewTicketForm({ kind, subject, context }: { kind: TicketKind; subject: string; context: string }) {
  const router = useRouter();
  const [k, setK] = useState<TicketKind>(kind);
  const [s, setS] = useState(subject);
  const [body, setBody] = useState("");
  const [err, setErr] = useState("");
  const [pending, start] = useTransition();
  const send = () =>
    start(async () => {
      setErr("");
      const r = await openTicket({ kind: k, subject: s, body, context });
      if (!r.ok) return setErr(r.error ?? "حصلت مشكلة. جرّب تاني.");
      router.push(`/dashboard/support/${r.id}`);
    });
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        send();
      }}
      className="space-y-4 rounded-2xl border border-line bg-surface p-5"
    >
      <label className="block text-sm font-medium text-ink">
        نوع الرسالة
        <select value={k} onChange={(e) => setK(e.target.value as TicketKind)} className={`${box} mt-1.5 h-11`}>
          {TICKET_KINDS.map((x) => (
            <option key={x} value={x}>{KIND_LABEL[x]}</option>
          ))}
        </select>
      </label>
      <label className="block text-sm font-medium text-ink">
        العنوان
        <input value={s} onChange={(e) => setS(e.target.value)} maxLength={LIMITS.subject} className={`${box} mt-1.5 h-11`} />
      </label>
      <label className="block text-sm font-medium text-ink">
        اشرح اللي حصل
        <textarea value={body} onChange={(e) => setBody(e.target.value)} maxLength={LIMITS.body} rows={6} className={`${box} mt-1.5`} />
      </label>
      {context ? (
        <p className="rounded-lg bg-canvas px-3 py-2 text-xs text-muted" dir="auto">
          هنبعت معاك تفاصيل تقنية بتساعدنا نلاقي المشكلة: {context}
        </p>
      ) : null}
      {err ? <p role="alert" className="text-sm text-danger">{err}</p> : null}
      <Button type="submit" loading={pending}>ابعت للتيم</Button>
    </form>
  );
}

export function ReplyForm({ ticketId, team }: { ticketId: string; team?: boolean }) {
  const router = useRouter();
  const [body, setBody] = useState("");
  const [err, setErr] = useState("");
  const [pending, start] = useTransition();
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          setErr("");
          const r = await (team ? teamReply(ticketId, body) : replyToTicket(ticketId, body));
          if (!r.ok) return setErr(r.error ?? "حصلت مشكلة.");
          setBody("");
          router.refresh();
        });
      }}
      className="space-y-3"
    >
      <textarea value={body} onChange={(e) => setBody(e.target.value)} maxLength={LIMITS.reply} rows={4} placeholder={team ? "ردّ على العميل…" : "أضف تفاصيل أو ردّ…"} aria-label="الرد" className={box} />
      {err ? <p role="alert" className="text-sm text-danger">{err}</p> : null}
      <Button type="submit" loading={pending} size="sm">{team ? "ابعت الرد" : "ابعت"}</Button>
    </form>
  );
}

export function StatusSelect({ ticketId, status }: { ticketId: string; status: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <select
      value={status}
      disabled={pending}
      aria-label="حالة التذكرة"
      onChange={(e) => start(async () => { await changeStatus(ticketId, e.target.value); router.refresh(); })}
      className={`${box} h-11 w-auto`}
    >
      {TICKET_STATUSES.map((x) => (
        <option key={x} value={x}>{STATUS_LABEL[x]}</option>
      ))}
    </select>
  );
}
