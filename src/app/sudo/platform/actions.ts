"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { isSudoUser } from "@/lib/auth";
import { PRICING_REV, normalizePricing } from "@/lib/pricing";
import { normalizeMethods } from "@/lib/pay-config";
import { normalizeIntegrations } from "@/lib/integrations";

type Result = { ok: boolean; error?: string };

async function save(key: string, value: unknown, isPublic: boolean, description: string): Promise<Result> {
  if (!(await isSudoUser())) return { ok: false, error: "Not allowed." };
  const supabase = await createClient();
  const { error } = await supabase.from("settings").upsert({ key, value, is_public: isPublic, description });
  if (error) return { ok: false, error: error.message };
  for (const p of ["/", "/pricing", "/dashboard/billing", "/dashboard", "/sudo", "/sudo/platform"]) revalidatePath(p);
  return { ok: true };
}

export async function savePricing(v: unknown): Promise<Result> {
  return save("pricing", { ...normalizePricing(v), rev: PRICING_REV }, true, "Plan prices, limits and fees (edited from SUDO)");
}
export async function saveMethods(v: unknown): Promise<Result> {
  return save("payment_methods", normalizeMethods(v), true, "How customers can pay (edited from SUDO)");
}
export async function saveIntegrations(v: unknown): Promise<Result> {
  return save("integrations", normalizeIntegrations(v), false, "Integrations and MCP registry (SUDO only, no secrets)");
}
