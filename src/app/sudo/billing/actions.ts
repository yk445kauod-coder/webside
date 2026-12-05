"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { isSudoUser } from "@/lib/auth";
import { uuidSchema } from "@/lib/schemas";

type Result = { ok: boolean; error?: string; submissionId?: string };

// Every export is a public endpoint: re-check SUDO here; the RPC checks it again.
export async function reviewSubscription(id: string, decision: "approve" | "reject", note?: string): Promise<Result> {
  if (!(await isSudoUser())) return { ok: false, error: "Not allowed." };
  if (!uuidSchema.safeParse(id).success) return { ok: false, error: "Unknown request." };
  const n = z.string().trim().max(500).safeParse(note ?? "");
  if (!n.success) return { ok: false, error: "Note is too long." };
  const supabase = await createClient();
  const { data: sub } = await supabase.from("subscriptions").select("site_id").eq("id", id).maybeSingle();
  const { error } = await supabase.rpc("sudo_review_subscription", { p_id: id, p_decision: decision, p_note: n.data || null });
  if (error) return { ok: false, error: error.message };
  // Confirmed payment publishes automatically: approve the site's waiting version and hand its id to the
  // browser, which calls the render route (rendering cannot run inside a server action).
  let submissionId: string | undefined;
  if (decision === "approve" && sub?.site_id) {
    const { data: open } = await supabase
      .from("submissions")
      .select("id")
      .eq("site_id", sub.site_id as string)
      .in("status", ["submitted", "under_review"])
      .order("submitted_at", { ascending: false })
      .limit(1);
    const sid = open?.[0]?.id as string | undefined;
    if (sid) {
      const r = await supabase.rpc("sudo_set_submission_status", { p_submission_id: sid, p_status: "approved", p_owner_notes: "Approved with the confirmed payment." });
      if (!r.error) submissionId = sid;
    }
  }
  revalidatePath("/sudo", "layout");
  revalidatePath("/dashboard/billing");
  return { ok: true, submissionId };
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
