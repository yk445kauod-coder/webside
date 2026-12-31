// The one-time package fee belongs to the account. Sites only pay hosting.
import type { Db } from "@/lib/db/query";
import { PLAN_TIER, setAccountTier } from "@/lib/account-plans";
import type { SitePlan } from "@/lib/limits";

export interface AccountOrder {
  id: string;
  user_id: string;
  plan: SitePlan;
  status: "pending" | "active" | "rejected";
  amount_egp: number;
  reference: string;
  created_at: string;
}

export const listOrders = async (db: Db, userId: string) =>
  (await db.all("SELECT * FROM account_orders WHERE user_id = ? ORDER BY created_at DESC", [userId])) as unknown as AccountOrder[];

/** Returns false when a request is already waiting. */
export async function createOrder(db: Db, userId: string, plan: SitePlan, amount: number, reference: string): Promise<boolean> {
  const id = crypto.randomUUID();
  await db.run("INSERT OR IGNORE INTO account_orders (id, user_id, plan, amount_egp, reference) VALUES (?, ?, ?, ?, ?)", [id, userId, plan, amount, reference]);
  return (await db.all("SELECT 1 AS x FROM account_orders WHERE id = ?", [id])).length > 0;
}

/** Only a pending order can be decided; approving sets the account tier. */
export async function reviewOrder(db: Db, id: string, approve: boolean): Promise<boolean> {
  const order = (await db.all("SELECT user_id, plan FROM account_orders WHERE id = ? AND status = 'pending'", [id]))[0];
  if (!order) return false;
  if (approve) await setAccountTier(db, String(order.user_id), PLAN_TIER[String(order.plan)] ?? "starter");
  await db.run("UPDATE account_orders SET status = ?, reviewed_at = ? WHERE id = ? AND status = 'pending'", [approve ? "active" : "rejected", new Date().toISOString(), id]);
  return true;
}
