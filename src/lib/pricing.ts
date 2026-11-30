// Prices, plan limits and fees. The defaults below are only the starting point: the platform owner
// edits them from SUDO (settings key "pricing") and every page reads the stored values.
import { PLAN_LIMITS, PLAN_PRICING_EGP, EDIT_FEE_EGP, ADDON_PRICES_EGP, SITE_PLANS, type SitePlan } from "@/lib/limits";

export interface PlanCfg {
  setup: number;
  monthly: number;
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
  business: "A small business website with its own address.",
  dynamic: "When you need orders, a database or an admin panel.",
};
const FEATURES: Record<SitePlan, string[]> = {
  menu: ["Tabbed, list or grid menu", "WhatsApp, QR code and opening hours", "Lives at web-side.pages.dev/your-name"],
  business: ["Your own yourname.pages.dev", "Motion graphics added by our team", "Contact, FAQ, gallery and more"],
  dynamic: ["Edit menu and orders yourself from a dashboard", "Real backend: connect your own, or we set it up", "Export your data any time"],
};

export const DEFAULT_PRICING: Pricing = {
  plans: Object.fromEntries(
    SITE_PLANS.map((p) => [
      p,
      {
        setup: PLAN_PRICING_EGP[p].setup,
        monthly: PLAN_PRICING_EGP[p].monthly,
        pages: PLAN_LIMITS[p].pages,
        blocksPerPage: PLAN_LIMITS[p].blocksPerPage,
        menuItemsPerPage: PLAN_LIMITS[p].menuItemsPerPage,
        note: NOTES[p],
        features: FEATURES[p],
        featured: p === "business",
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
      monthly: int(r.monthly, 0, 100_000, d.monthly),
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

/** What the owner pays for one request: the first approved subscription of a site also carries the setup fee. */
export function amountFor(pr: Pricing, plan: SitePlan, firstEver: boolean): number {
  const p = pr.plans[plan];
  return p.monthly + (firstEver ? p.setup : 0);
}
