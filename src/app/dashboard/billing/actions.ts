"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getSessionUser } from "@/lib/auth";
import { uuidSchema } from "@/lib/schemas";
import { isSitePlan } from "@/lib/limits";
import { getDb } from "@/lib/db/runtime";
import { PLAN_TIER, TIERS, accountTier } from "@/lib/account-plans";

type Result = { ok: boolean; error?: string };

const refSchema = z.string().trim().min(3, "اكتب رقم أو اسم التحويل عشان نطابقه.").max(200, "المرجع طويل.");

/** The owner asks for a month of a plan. SUDO checks the transfer and approves; nothing is active until then. */
export async function requestSubscription(siteId: string, plan: string, reference: string): Promise<Result> {
  if (!uuidSchema.safeParse(siteId).success) return { ok: false, error: "موقع غير معروف." };
  if (!isSitePlan(plan)) return { ok: false, error: "باقة غير معروفة." };
  const ref = refSchema.safeParse(reference);
  if (!ref.success) return { ok: false, error: ref.error.issues[0]?.message };
  const user = await getSessionUser();
  if (!user) return { ok: false, error: "سجّل دخولك الأول." };
  const tier = await accountTier(await getDb(), user.id);
  if (TIERS.indexOf(PLAN_TIER[plan]) > TIERS.indexOf(tier)) return { ok: false, error: "الباقة دي محتاجة ترقية باقة الحساب الأول." };
  const supabase = await createClient();
  const { error } = await supabase
    .from("subscriptions")
    .insert({ site_id: siteId, plan, amount_egp: 0, payment_method: "instapay", payment_reference: ref.data });
  if (error) return { ok: false, error: error.message };
  revalidatePath("/dashboard/billing");
  return { ok: true };
}
