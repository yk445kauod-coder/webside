// Support desk: customers write to the WebSide team (complaints, AI problems, ideas, questions) and follow the
// replies; SUDO answers from an inbox. Pure helpers live here so they are easy to test; storage is in support-db.ts.

export const TICKET_KINDS = ["complaint", "ai", "bug", "question", "idea"] as const;
export type TicketKind = (typeof TICKET_KINDS)[number];
export const TICKET_STATUSES = ["open", "in_progress", "resolved"] as const;
export type TicketStatus = (typeof TICKET_STATUSES)[number];

export const KIND_LABEL: Record<TicketKind, string> = {
  complaint: "شكوى",
  ai: "مشكلة في الذكاء الاصطناعي",
  bug: "مشكلة في الموقع أو المحرر",
  question: "سؤال",
  idea: "اقتراح",
};
export const STATUS_LABEL: Record<TicketStatus, string> = {
  open: "مفتوحة",
  in_progress: "قيد المتابعة",
  resolved: "اتحلت",
};

export const LIMITS = { subject: 120, body: 4000, context: 1500, reply: 4000, openPerUser: 5, perDay: 10 } as const;

export const isKind = (v: unknown): v is TicketKind => typeof v === "string" && (TICKET_KINDS as readonly string[]).includes(v);
export const isStatus = (v: unknown): v is TicketStatus => typeof v === "string" && (TICKET_STATUSES as readonly string[]).includes(v);

const clip = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\u0000/g, "").trim().slice(0, max) : "");

export type NewTicket = { kind: TicketKind; subject: string; body: string; context: string };

/** Cleans a submitted ticket; returns an Arabic error message when something is missing. */
export function normalizeTicket(input: unknown): { ok: true; value: NewTicket } | { ok: false; error: string } {
  const o = input && typeof input === "object" ? (input as Record<string, unknown>) : {};
  const kind = isKind(o.kind) ? o.kind : "question";
  const subject = clip(o.subject, LIMITS.subject);
  const body = clip(o.body, LIMITS.body);
  if (subject.length < 3) return { ok: false, error: "اكتب عنوان قصير للمشكلة." };
  if (body.length < 10) return { ok: false, error: "اشرح المشكلة بشكل أوضح (10 حروف على الأقل)." };
  return { ok: true, value: { kind, subject, body, context: clip(o.context, LIMITS.context) } };
}

export function normalizeReply(input: unknown): { ok: true; value: string } | { ok: false; error: string } {
  const body = clip(input, LIMITS.reply);
  return body.length < 2 ? { ok: false, error: "اكتب الرد الأول." } : { ok: true, value: body };
}

/** Where the "report this problem" links send the customer, with the failing context pre-filled. */
export function reportLink(kind: TicketKind, subject: string, context = ""): string {
  const q = new URLSearchParams({ kind, subject: subject.slice(0, LIMITS.subject) });
  if (context) q.set("ctx", context.slice(0, 600));
  return `/dashboard/support?${q.toString()}`;
}
