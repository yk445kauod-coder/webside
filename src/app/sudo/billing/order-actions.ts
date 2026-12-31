"use server";

import { revalidatePath } from "next/cache";
import { isSudoUser } from "@/lib/auth";
import { getDb } from "@/lib/db/runtime";
import { reviewOrder } from "@/lib/account-orders";

export async function decideOrder(formData: FormData): Promise<void> {
  if (!(await isSudoUser())) return;
  await reviewOrder(await getDb(), String(formData.get("id") ?? ""), formData.get("decision") === "approve");
  revalidatePath("/sudo/billing");
}
