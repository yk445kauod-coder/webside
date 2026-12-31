"use server";

import { revalidatePath } from "next/cache";
import { getSessionUser } from "@/lib/auth";
import { getDb } from "@/lib/db/runtime";
import { isSitePlan } from "@/lib/limits";
import { loadPricing } from "@/lib/platform";
import { createOrder } from "@/lib/account-orders";

export async function requestPackage(formData: FormData): Promise<void> {
  const user = await getSessionUser();
  const plan = String(formData.get("plan") ?? "");
  const reference = String(formData.get("reference") ?? "").trim();
  if (!user || !isSitePlan(plan) || reference.length < 3 || reference.length > 200) return;
  // The amount comes from the server's price list, never from the form.
  await createOrder(await getDb(), user.id, plan, (await loadPricing()).plans[plan].setup, reference);
  revalidatePath("/dashboard/billing");
}
