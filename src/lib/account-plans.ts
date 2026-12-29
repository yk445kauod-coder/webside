// Plans belong to the account; only hosting is billed per site. SUDO assigns the tier.
import type { Db } from "@/lib/db/query";

export const TIERS = ["starter", "growth", "unlimited"] as const;
export type Tier = (typeof TIERS)[number];

/** null = no limit. Edits and AI credits are monthly. */
export const TIER_LIMITS: Record<Tier, { sites: number | null; edits: number | null; credits: number }> = {
  starter: { sites: 2, edits: 3, credits: 50 },
  growth: { sites: 5, edits: 10, credits: 200 },
  unlimited: { sites: null, edits: null, credits: 1000 },
};

export const isTier = (v: unknown): v is Tier => typeof v === "string" && (TIERS as readonly string[]).includes(v);

export const monthStart = (now = new Date()) => new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString();

export async function accountTier(db: Db, userId: string): Promise<Tier> {
  const row = (await db.all("SELECT tier FROM account_plans WHERE user_id = ?", [userId]))[0];
  return isTier(row?.tier) ? row.tier : "starter";
}

export async function setAccountTier(db: Db, userId: string, tier: Tier): Promise<void> {
  await db.run("INSERT INTO account_plans (user_id, tier) VALUES (?, ?) ON CONFLICT(user_id) DO UPDATE SET tier = excluded.tier", [userId, tier]);
}

/** Sites created this month. A ledger, so deleting a site does not give the slot back. */
export async function sitesUsedThisMonth(db: Db, userId: string, now = new Date()): Promise<number> {
  const row = (await db.all("SELECT COUNT(*) AS n FROM usage_events WHERE user_id = ? AND kind = 'site' AND created_at >= ?", [userId, monthStart(now)]))[0];
  return Number(row?.n ?? 0);
}

export async function recordSiteCreated(db: Db, userId: string, now = new Date()): Promise<void> {
  await db.run("INSERT INTO usage_events (id, user_id, kind, created_at) VALUES (?, ?, 'site', ?)", [crypto.randomUUID(), userId, now.toISOString()]);
}
