"use server";

import { revalidatePath } from "next/cache";
import { getSessionUser, isSudoUser } from "@/lib/auth";
import { getDb } from "@/lib/db/runtime";
import { uuidSchema } from "@/lib/schemas";
import { isStatus, normalizeReply } from "@/lib/support";
import { addMessage, setStatus } from "@/lib/support-db";

type Result = { ok: boolean; error?: string };

async function guard(id: string): Promise<{ email: string } | Result> {
  const user = await getSessionUser();
  if (!user || !(await isSudoUser())) return { ok: false, error: "غير مصرّح." };
  if (!uuidSchema.safeParse(id).success) return { ok: false, error: "تذكرة غير معروفة." };
  return { email: user.email ?? "" };
}

export async function teamReply(ticketId: string, body: string): Promise<Result> {
  const g = await guard(ticketId);
  if (!("email" in g)) return g;
  const m = normalizeReply(body);
  if (!m.ok) return m;
  if (!(await addMessage(await getDb(), ticketId, "team", g.email, m.value))) return { ok: false, error: "تذكرة غير معروفة." };
  revalidatePath(`/sudo/support/${ticketId}`);
  revalidatePath("/sudo/support");
  return { ok: true };
}

export async function changeStatus(ticketId: string, status: string): Promise<Result> {
  const g = await guard(ticketId);
  if (!("email" in g)) return g;
  if (!isStatus(status)) return { ok: false, error: "حالة غير معروفة." };
  await setStatus(await getDb(), ticketId, status);
  revalidatePath(`/sudo/support/${ticketId}`);
  revalidatePath("/sudo/support");
  return { ok: true };
}
