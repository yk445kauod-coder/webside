"use server";

import { revalidatePath } from "next/cache";
import { getSessionUser } from "@/lib/auth";
import { getDb } from "@/lib/db/runtime";
import { providerDef, validateConfig } from "@/lib/site-integrations";
import { putSecret, secretsConfigured } from "@/lib/secrets";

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

/** Neon AI Gateway: the token is encrypted server-side (WS_SECRET_KEY) and never rendered back or put in the site. */
export async function saveAiGateway(slug: string, url: string, token: string, model: string): Promise<Result> {
  const o = await owned(slug);
  if ("error" in o) return { ok: false, error: o.error };
  if (!secretsConfigured()) return { ok: false, error: "تخزين الأسرار مش متفعّل على السيرفر: لازم متغير WS_SECRET_KEY (16+ حرف) في إعدادات Cloudflare." };
  const u = url.trim().replace(/\/+$/, "");
  if (!/^https:\/\/[^\s]+$/.test(u) || u.length > 300) return { ok: false, error: "الرابط لازم يبدأ بـ https://" };
  if (token.trim().length < 8 || token.length > 500) return { ok: false, error: "التوكن غير صحيح." };
  await putSecret(o.db, o.siteId, "ai", JSON.stringify({ url: u, token: token.trim() }));
  const v = validateConfig("ai", { model });
  if ("error" in v) return { ok: false, error: v.error };
  await o.db.run(
    "INSERT INTO site_integrations (site_id, provider, config, enabled, updated_at) VALUES (?,?,?,1,?) ON CONFLICT(site_id, provider) DO UPDATE SET config=excluded.config, enabled=1, updated_at=excluded.updated_at",
    [o.siteId, "ai", JSON.stringify(v.config), new Date().toISOString()],
  );
  revalidatePath(`/dashboard/sites/${slug}/integrations`);
  return { ok: true };
}

export async function removeAiGateway(slug: string): Promise<Result> {
  const o = await owned(slug);
  if ("error" in o) return { ok: false, error: o.error };
  await o.db.run("DELETE FROM site_secrets WHERE site_id = ? AND name = 'ai'", [o.siteId]);
  await o.db.run("DELETE FROM site_integrations WHERE site_id = ? AND provider = 'ai'", [o.siteId]);
  revalidatePath(`/dashboard/sites/${slug}/integrations`);
  return { ok: true };
}
