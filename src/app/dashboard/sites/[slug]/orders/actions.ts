"use server";

import { revalidatePath } from "next/cache";
import { getSessionUser } from "@/lib/auth";
import { getDb } from "@/lib/db/runtime";
import { isOrderStatus } from "@/lib/orders";

export async function setOrderStatus(slug: string, orderId: string, status: string): Promise<void> {
  const user = await getSessionUser();
  if (!user || !isOrderStatus(status)) return;
  const db = await getDb();
  await db.run("UPDATE orders SET status = ? WHERE id = ? AND site_id IN (SELECT id FROM sites WHERE slug = ? AND owner_id = ?)", [status, orderId, slug, user.id]);
  revalidatePath(`/dashboard/sites/${slug}/orders`);
}
