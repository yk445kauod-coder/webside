import { createClient } from "@/lib/supabase/server";
import { DEFAULT_PRICING, PRICING_REV, normalizePricing, type Pricing } from "@/lib/pricing";
import { DEFAULT_METHODS, normalizeMethods, type PaymentMethod } from "@/lib/pay-config";
import { normalizeIntegrations, type Integration } from "@/lib/integrations";

async function read(key: string): Promise<unknown> {
  try {
    const supabase = await createClient();
    const { data } = await supabase.from("settings").select("value").eq("key", key).maybeSingle();
    return data?.value;
  } catch {
    return undefined;
  }
}

export async function loadPricing(): Promise<Pricing> {
  const v = await read("pricing");
  if (v === undefined || v === null) return DEFAULT_PRICING;
  // Prices saved before the two-plan reset (older revision) must not override the new defaults.
  if ((v as { rev?: unknown }).rev !== PRICING_REV) return DEFAULT_PRICING;
  return normalizePricing(v);
}

export async function loadMethods(): Promise<PaymentMethod[]> {
  const v = await read("payment_methods");
  return v === undefined || v === null ? DEFAULT_METHODS : normalizeMethods(v);
}

/** SUDO only: the registry is not a public setting, so other users simply read nothing. */
export async function loadIntegrations(): Promise<Integration[]> {
  return normalizeIntegrations(await read("integrations"));
}
