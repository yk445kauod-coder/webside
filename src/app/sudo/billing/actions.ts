"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { isSudoUser } from "@/lib/auth";
import { uuidSchema } from "@/lib/schemas";

type Result = { ok: boolean; error?: string };

// Every export is a public endpoint: re-check SUDO here; the RPC checks it again.
export async function reviewSubscription(id: string, decision: "approve" | "reject", note?: string): Promise<Result> {
  if (!(await isSudoUser())) return { ok: false, error: "Not allowed." };
  if (!uuidSchema.safeParse(id).success) return { ok: false, error: "Unknown request." };
  const n = z.string().trim().max(500).safeParse(note ?? "");
  if (!n.success) return { ok: false, error: "Note is too long." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("sudo_review_subscription", { p_id: id, p_decision: decision, p_note: n.data || null });
  if (error) return { ok: false, error: error.message };
  revalidatePath("/sudo", "layout");
  revalidatePath("/dashboard/billing");
  return { ok: true };
}

/** Turn paid-subscription checking on or off for publishing (off during the free test phase). */
export async function setBillingEnforced(on: boolean): Promise<Result> {
  if (!(await isSudoUser())) return { ok: false, error: "Not allowed." };
  const supabase = await createClient();
  const { error } = await supabase
    .from("settings")
    .upsert({ key: "billing_enforced", value: !!on, is_public: true, description: "When true, a site needs an active subscription to be submitted for publishing" });
  if (error) return { ok: false, error: error.message };
  revalidatePath("/sudo", "layout");
  return { ok: true };
}
