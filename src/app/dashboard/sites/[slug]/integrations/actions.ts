"use server";

import { revalidatePath } from "next/cache";
import { getSessionUser } from "@/lib/auth";
import { getDb } from "@/lib/db/runtime";
import { providerDef, validateConfig } from "@/lib/site-integrations";

type Result = { ok: boolean; error?: string };

async function owned(slug: string) {
  const user = await getSessionUser();
  if (!user) return { error: "سجّل دخولك الأول." } as const;
  const db = await getDb();
  const site = (await db.all("SELECT id, plan FROM sites WHERE slug = ? AND owner_id = ?", [slug, user.id]))[0];
  if (!site) return { error: "الموقع مش موجود." } as const;
  if (site.plan !== "dynamic") return { error: "التكاملات متاحة في باقة الديناميك فقط." } as const;
  return { db, siteId: String(site.id) } as const;
}

export async function saveIntegration(slug: string, provider: string, input: Record<string, unknown>, enabled: boolean): Promise<Result> {
  if (!providerDef(provider)) return { ok: false, error: "تكامل غير معروف." };
  const o = await owned(slug);
  if ("error" in o) return { ok: false, error: o.error };
  const v = validateConfig(provider, input ?? {});
  if ("error" in v) return { ok: false, error: v.error };
  await o.db.run(
    "INSERT INTO site_integrations (site_id, provider, config, enabled, updated_at) VALUES (?,?,?,?,?) ON CONFLICT(site_id, provider) DO UPDATE SET config=excluded.config, enabled=excluded.enabled, updated_at=excluded.updated_at",
    [o.siteId, provider, JSON.stringify(v.config), enabled ? 1 : 0, new Date().toISOString()],
  );
  revalidatePath(`/dashboard/sites/${slug}/integrations`);
  return { ok: true };
}

export async function removeIntegration(slug: string, provider: string): Promise<Result> {
  if (!providerDef(provider)) return { ok: false, error: "تكامل غير معروف." };
  const o = await owned(slug);
  if ("error" in o) return { ok: false, error: o.error };
  await o.db.run("DELETE FROM site_integrations WHERE site_id = ? AND provider = ?", [o.siteId, provider]);
  revalidatePath(`/dashboard/sites/${slug}/integrations`);
  return { ok: true };
}
