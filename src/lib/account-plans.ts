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

export const PLAN_TIER: Record<string, Tier> = { menu: "starter", dynamic: "growth", agency: "unlimited" };

export const isTier = (v: unknown): v is Tier => typeof v === "string" && (TIERS as readonly string[]).includes(v);

export const monthStart = (now = new Date()) => new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString();

export async function accountTier(db: Db, userId: string): Promise<Tier> {
  const row = (await db.all("SELECT tier FROM account_plans WHERE user_id = ?", [userId]))[0];
  const manual: Tier = isTier(row?.tier) ? row.tier : "starter";
  // A running paid subscription lifts the account too; the higher of the two wins.
  const paid = await db.all(
    "SELECT s.plan AS plan FROM subscriptions s JOIN sites t ON t.id = s.site_id WHERE t.owner_id = ? AND s.status = 'active' AND s.period_end > ?",
    [userId, new Date().toISOString()],
  );
  return paid.reduce<Tier>((best, p) => {
    const tier = PLAN_TIER[String(p.plan)] ?? "starter";
    return TIERS.indexOf(tier) > TIERS.indexOf(best) ? tier : best;
  }, manual);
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

/** Atomically takes one unit of a monthly allowance. Returns its id (for refunds), or null when used up. */
export async function takeUsage(db: Db, userId: string, kind: "ai" | "ai_step" | "edit", limit: number | null, now = new Date()): Promise<string | null> {
  const id = crypto.randomUUID();
  await db.run(
    "INSERT INTO usage_events (id, user_id, kind, created_at) SELECT ?, ?, ?, ? WHERE (SELECT COUNT(*) FROM usage_events WHERE user_id = ? AND kind = ? AND created_at >= ?) < ?",
    [id, userId, kind, now.toISOString(), userId, kind, monthStart(now), limit ?? Number.MAX_SAFE_INTEGER],
  );
  return (await db.all("SELECT id FROM usage_events WHERE id = ?", [id])).length ? id : null;
}

export async function refundUsage(db: Db, id: string): Promise<void> {
  await db.run("DELETE FROM usage_events WHERE id = ?", [id]);
}

export async function accountUsage(db: Db, userId: string, now = new Date()) {
  const tier = await accountTier(db, userId);
  const rows = await db.all("SELECT kind, COUNT(*) AS n FROM usage_events WHERE user_id = ? AND created_at >= ? GROUP BY kind", [userId, monthStart(now)]);
  const used = (kind: string) => Number(rows.find((r) => r.kind === kind)?.n ?? 0);
  return { tier, limits: TIER_LIMITS[tier], sites: used("site"), edits: used("edit"), credits: used("ai") };
}
