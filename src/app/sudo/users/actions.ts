"use server";

import { revalidatePath } from "next/cache";
import { isSudoUser } from "@/lib/auth";
import { getDb } from "@/lib/db/runtime";
import { uuidSchema } from "@/lib/schemas";
import { isTier, setAccountTier } from "@/lib/account-plans";

export async function changeTier(formData: FormData): Promise<void> {
  if (!(await isSudoUser())) return;
  const id = String(formData.get("userId") ?? "");
  const tier = formData.get("tier");
  if (!uuidSchema.safeParse(id).success || !isTier(tier)) return;
  await setAccountTier(await getDb(), id, tier);
  revalidatePath("/sudo/users");
}
