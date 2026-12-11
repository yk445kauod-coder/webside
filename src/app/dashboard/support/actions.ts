"use server";

import { revalidatePath } from "next/cache";
import { getSessionUser } from "@/lib/auth";
import { getDb } from "@/lib/db/runtime";
import { uuidSchema } from "@/lib/schemas";
import { normalizeReply, normalizeTicket } from "@/lib/support";
import { addMessage, createTicket } from "@/lib/support-db";

type Result = { ok: boolean; error?: string; id?: string };

/** A customer opens a ticket (complaint, AI problem, bug, question or idea). */
export async function openTicket(input: unknown): Promise<Result> {
  const user = await getSessionUser();
  if (!user) return { ok: false, error: "سجّل دخولك الأول." };
  const t = normalizeTicket(input);
  if (!t.ok) return t;
  const r = await createTicket(await getDb(), { id: user.id, email: user.email ?? "" }, t.value);
  if (!r.ok) return r;
  revalidatePath("/dashboard/support");
  return { ok: true, id: r.id };
}

/** The customer adds to their own ticket; this also reopens it if it was marked solved. */
export async function replyToTicket(ticketId: string, body: string): Promise<Result> {
  const user = await getSessionUser();
  if (!user) return { ok: false, error: "سجّل دخولك الأول." };
  if (!uuidSchema.safeParse(ticketId).success) return { ok: false, error: "تذكرة غير معروفة." };
  const m = normalizeReply(body);
  if (!m.ok) return m;
  const done = await addMessage(await getDb(), ticketId, "user", user.email ?? "", m.value, user.id);
  if (!done) return { ok: false, error: "تذكرة غير معروفة." };
  revalidatePath(`/dashboard/support/${ticketId}`);
  return { ok: true };
}
