// Prices, plan limits and fees. The defaults below are only the starting point: the platform owner
// edits them from SUDO (settings key "pricing") and every page reads the stored values.
import { PLAN_LIMITS, PLAN_SITE_CAP, PLAN_PRICING_EGP, EDIT_FEE_EGP, ADDON_PRICES_EGP, SITE_PLANS, type SitePlan } from "@/lib/limits";

export interface PlanCfg {
  setup: number;
  hosting: number;
  sites: number;
  pages: number;
  blocksPerPage: number;
  menuItemsPerPage: number;
  note: string;
  features: string[];
  featured: boolean;
  from: boolean;
}

export interface Pricing {
  plans: Record<SitePlan, PlanCfg>;
  editFee: number;
  domainFee: number;
  migrationFee: number;
  annualFreeMonths: number;
}

const NOTES: Record<SitePlan, string> = {
  menu: "For cafés, restaurants and shops that need a menu or catalog online.",
  dynamic: "When you need orders, a database or an admin panel.",
};
const FEATURES: Record<SitePlan, string[]> = {
  menu: ["Tabbed, list or grid menu", "WhatsApp, QR code and opening hours", "Lives at web-side.pages.dev/your-name"],
  dynamic: ["Edit menu and orders yourself from a dashboard", "Real backend: forms, database and your own keys", "Premium animated & 3D templates", "Export your data any time"],
};

/**
 * Bump when the default plans/prices change on purpose: prices saved from SUDO under an older revision
 * are ignored (the new defaults show) until SUDO saves again, which stamps the current revision.
 */
export const PRICING_REV = 2;

export const DEFAULT_PRICING: Pricing = {
  plans: Object.fromEntries(
    SITE_PLANS.map((p) => [
      p,
      {
        setup: PLAN_PRICING_EGP[p].setup,
        hosting: PLAN_PRICING_EGP[p].hosting,
        sites: PLAN_SITE_CAP[p],
        pages: PLAN_LIMITS[p].pages,
        blocksPerPage: PLAN_LIMITS[p].blocksPerPage,
        menuItemsPerPage: PLAN_LIMITS[p].menuItemsPerPage,
        note: NOTES[p],
        features: FEATURES[p],
        featured: p === "dynamic",
        from: p === "dynamic",
      } satisfies PlanCfg,
    ]),
  ) as Record<SitePlan, PlanCfg>,
  editFee: EDIT_FEE_EGP,
  domainFee: ADDON_PRICES_EGP.domain,
  migrationFee: ADDON_PRICES_EGP.migration,
  annualFreeMonths: 2,
};

const int = (v: unknown, min: number, max: number, d: number) => {
  const n = typeof v === "string" && v.trim() !== "" ? Number(v) : v;
  return typeof n === "number" && Number.isFinite(n) ? Math.max(min, Math.min(max, Math.round(n))) : d;
};
const str = (v: unknown, max: number, d: string) => (typeof v === "string" ? v.trim().slice(0, max) : d);

/** Anything stored or submitted is cleaned here, so a bad value can never reach a customer page. */
export function normalizePricing(v: unknown): Pricing {
  const o = v && typeof v === "object" ? (v as Record<string, unknown>) : {};
  const rawPlans = o.plans && typeof o.plans === "object" ? (o.plans as Record<string, unknown>) : {};
  const plans = {} as Record<SitePlan, PlanCfg>;
  for (const p of SITE_PLANS) {
    const d = DEFAULT_PRICING.plans[p];
    const r = rawPlans[p] && typeof rawPlans[p] === "object" ? (rawPlans[p] as Record<string, unknown>) : {};
    const feats = Array.isArray(r.features) ? r.features.filter((x): x is string => typeof x === "string").map((x) => x.trim().slice(0, 160)).filter(Boolean).slice(0, 8) : d.features;
    plans[p] = {
      setup: int(r.setup, 0, 1_000_000, d.setup),
      hosting: int(r.hosting, 0, 100_000, d.hosting),
      sites: int(r.sites, 1, 1000, d.sites),
      pages: int(r.pages, 1, 100, d.pages),
      blocksPerPage: int(r.blocksPerPage, 1, 1000, d.blocksPerPage),
      menuItemsPerPage: int(r.menuItemsPerPage, 1, 5000, d.menuItemsPerPage),
      note: str(r.note, 200, d.note),
      features: feats,
      featured: typeof r.featured === "boolean" ? r.featured : d.featured,
      from: typeof r.from === "boolean" ? r.from : d.from,
    };
  }
  return {
    plans,
    editFee: int(o.editFee, 0, 100_000, DEFAULT_PRICING.editFee),
    domainFee: int(o.domainFee, 0, 100_000, DEFAULT_PRICING.domainFee),
    migrationFee: int(o.migrationFee, 0, 100_000, DEFAULT_PRICING.migrationFee),
    annualFreeMonths: int(o.annualFreeMonths, 0, 11, DEFAULT_PRICING.annualFreeMonths),
  };
}

/** Marketing view of the hosting fee: a share of the plan price. The exact EGP number is always shown at payment. */
export const hostingPercent = (c: Pick<PlanCfg, "setup" | "hosting">) => (c.setup > 0 ? Math.max(1, Math.round((c.hosting / c.setup) * 100)) : 0);

/** What the owner pays for one request: the first approved subscription of a site also carries the setup fee. */
export function amountFor(pr: Pricing, plan: SitePlan, firstEver: boolean): number {
  const p = pr.plans[plan];
  return p.hosting + (firstEver ? p.setup : 0);
}
