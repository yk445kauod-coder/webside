import type { Db } from "@/lib/db/query";
import { LIMITS, isStatus, type NewTicket, type TicketKind, type TicketStatus } from "@/lib/support";

export interface Ticket {
  id: string;
  user_id: string;
  email: string;
  kind: TicketKind;
  subject: string;
  context: string;
  status: TicketStatus;
  created_at: string;
  updated_at: string;
  messages?: number;
}
export interface TicketMessage {
  id: string;
  ticket_id: string;
  author: "user" | "team";
  author_email: string | null;
  body: string;
  created_at: string;
}

const s = (v: unknown) => (typeof v === "string" ? v : String(v ?? ""));
const toTicket = (r: Record<string, unknown>): Ticket => ({
  id: s(r.id),
  user_id: s(r.user_id),
  email: s(r.email),
  kind: s(r.kind) as TicketKind,
  subject: s(r.subject),
  context: s(r.context),
  status: (isStatus(r.status) ? r.status : "open") as TicketStatus,
  created_at: s(r.created_at),
  updated_at: s(r.updated_at),
  messages: r.messages === undefined ? undefined : Number(r.messages),
});

/** Creates the ticket and its first message. Throttled so one account cannot flood the inbox. */
export async function createTicket(db: Db, user: { id: string; email: string }, t: NewTicket): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const open = (await db.all("SELECT COUNT(*) AS n FROM support_tickets WHERE user_id = ? AND status != 'resolved'", [user.id]))[0];
  if (Number(open?.n ?? 0) >= LIMITS.openPerUser) return { ok: false, error: "عندك تذاكر مفتوحة كتير. استنى ردنا عليها أو أضف تفاصيل فيها." };
  const day = (await db.all("SELECT COUNT(*) AS n FROM support_tickets WHERE user_id = ? AND created_at > strftime('%Y-%m-%dT%H:%M:%fZ','now','-1 day')", [user.id]))[0];
  if (Number(day?.n ?? 0) >= LIMITS.perDay) return { ok: false, error: "وصلت للحد اليومي للرسائل. جرّب بكرة." };
  const id = crypto.randomUUID();
  await db.run("INSERT INTO support_tickets (id, user_id, email, kind, subject, context) VALUES (?,?,?,?,?,?)", [id, user.id, user.email, t.kind, t.subject, t.context]);
  await db.run("INSERT INTO support_messages (id, ticket_id, author, author_email, body) VALUES (?,?,?,?,?)", [crypto.randomUUID(), id, "user", user.email, t.body]);
  return { ok: true, id };
}

export async function listTickets(db: Db, opts: { userId?: string; status?: string } = {}): Promise<Ticket[]> {
  const where: string[] = [];
  const params: unknown[] = [];
  if (opts.userId) {
    where.push("t.user_id = ?");
    params.push(opts.userId);
  }
  if (opts.status && isStatus(opts.status)) {
    where.push("t.status = ?");
    params.push(opts.status);
  }
  const rows = await db.all(
    `SELECT t.*, (SELECT COUNT(*) FROM support_messages m WHERE m.ticket_id = t.id) AS messages FROM support_tickets t ${where.length ? "WHERE " + where.join(" AND ") : ""} ORDER BY t.updated_at DESC LIMIT 200`,
    params,
  );
  return rows.map(toTicket);
}

/** One ticket with its thread. Pass userId to restrict to the owner (customers); omit it for SUDO. */
export async function getTicket(db: Db, id: string, userId?: string): Promise<{ ticket: Ticket; messages: TicketMessage[] } | null> {
  const rows = await db.all(`SELECT * FROM support_tickets WHERE id = ?${userId ? " AND user_id = ?" : ""}`, userId ? [id, userId] : [id]);
  if (!rows[0]) return null;
  const msgs = await db.all("SELECT * FROM support_messages WHERE ticket_id = ? ORDER BY created_at ASC, rowid ASC", [id]);
  return {
    ticket: toTicket(rows[0]),
    messages: msgs.map((m) => ({ id: s(m.id), ticket_id: s(m.ticket_id), author: m.author === "team" ? "team" : "user", author_email: m.author_email ? s(m.author_email) : null, body: s(m.body), created_at: s(m.created_at) })),
  };
}

/** A customer reply reopens a resolved ticket; a team reply moves an open one to in-progress. */
export async function addMessage(db: Db, ticketId: string, author: "user" | "team", email: string, body: string, userId?: string): Promise<boolean> {
  const t = await getTicket(db, ticketId, userId);
  if (!t) return false;
  await db.run("INSERT INTO support_messages (id, ticket_id, author, author_email, body) VALUES (?,?,?,?,?)", [crypto.randomUUID(), ticketId, author, email, body]);
  const next: TicketStatus = author === "user" ? "open" : t.ticket.status === "open" ? "in_progress" : t.ticket.status;
  await db.run("UPDATE support_tickets SET status = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = ?", [next, ticketId]);
  return true;
}

export async function setStatus(db: Db, ticketId: string, status: TicketStatus): Promise<void> {
  await db.run("UPDATE support_tickets SET status = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = ?", [status, ticketId]);
}

export async function countOpen(db: Db): Promise<number> {
  return Number((await db.all("SELECT COUNT(*) AS n FROM support_tickets WHERE status = 'open'"))[0]?.n ?? 0);
}
