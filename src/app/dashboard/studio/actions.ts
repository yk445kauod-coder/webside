"use server";

import { revalidatePath } from "next/cache";
import { getSessionUser, isSudoUser } from "@/lib/auth";
import { getDb } from "@/lib/db/runtime";
import { TIER_LIMITS, accountTier, recordSiteCreated, sitesUsedThisMonth } from "@/lib/account-plans";
import { STUDIO_FILES, type Files } from "@/lib/studio";
import { ORDER_STATUS, isSlug, parseMenu, siteByOwner, siteBySlug } from "@/lib/studio-site";

export async function publishStudio(slug: string, files: Files): Promise<{ url?: string; error?: string }> {
  const user = await getSessionUser();
  if (!user) return { error: "سجّل دخول الأول." };
  const clean = Object.fromEntries(STUDIO_FILES.map((f) => [f, String(files?.[f] ?? "")]));
  const stored = JSON.stringify(clean);
  if (stored.length > 200_000) return { error: "المشروع كبير على النشر." };
  const db = await getDb();
  const mine = await siteByOwner(db, user.id);
  const address = mine?.slug ?? slug.trim().toLowerCase();
  if (!isSlug(address)) return { error: "العنوان: حروف إنجليزي صغيرة وأرقام وشرطة (3 لـ 40)." };
  if (!mine) {
    if (await siteBySlug(db, address)) return { error: "العنوان ده متاخد." };
    const limit = TIER_LIMITS[await accountTier(db, user.id)].sites;
    if (limit !== null && !(await isSudoUser()) && (await sitesUsedThisMonth(db, user.id)) >= limit) return { error: "وصلت لحد المواقع في باقتك الشهر ده." };
  }
  await db.run(
    "INSERT INTO studio_sites (owner_id, slug, files) VALUES (?, ?, ?) ON CONFLICT(owner_id) DO UPDATE SET files = excluded.files, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')",
    [user.id, address, stored],
  );
  if (!mine) await recordSiteCreated(db, user.id);
  return { url: `/c/${address}` };
}

export async function saveMenu(formData: FormData): Promise<void> {
  const user = await getSessionUser();
  if (!user) return;
  const phone = String(formData.get("phone") ?? "").replace(/\D/g, "").slice(0, 15);
  const menu = parseMenu(String(formData.get("menu") ?? "").slice(0, 30_000));
  await (await getDb()).run("UPDATE studio_sites SET menu = ?, phone = ? WHERE owner_id = ?", [JSON.stringify(menu), phone, user.id]);
  revalidatePath("/dashboard/studio/manage");
}

export async function setOrderStatus(formData: FormData): Promise<void> {
  const user = await getSessionUser();
  const status = String(formData.get("status") ?? "");
  if (!user || !(ORDER_STATUS as readonly string[]).includes(status)) return;
  await (await getDb()).run("UPDATE studio_orders SET status = ? WHERE id = ? AND owner_id = ?", [status, String(formData.get("id") ?? ""), user.id]);
  revalidatePath("/dashboard/studio/manage");
}
