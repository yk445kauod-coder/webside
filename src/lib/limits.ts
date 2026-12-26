// Content limits shared by the editor (maxLength on inputs) and the server
// (zod validation). Keeping one copy means the UI can never let a customer type
// something the server will then refuse to save.

/** Packages. Enforced in Postgres (supabase/migrations/00005); a unit test keeps the numbers in sync. */
export type SitePlan = "menu" | "dynamic" | "agency";
export const SITE_PLANS: SitePlan[] = ["menu", "dynamic", "agency"];

export const PLAN_LIMITS: Record<
  SitePlan,
  { label: string; pages: number; blocksPerPage: number; menuItemsPerPage: number }
> = {
  menu: { label: "Menu & Catalog", pages: 3, blocksPerPage: 80, menuItemsPerPage: 800 },
  dynamic: { label: "Dynamic Catalog", pages: 5, blocksPerPage: 120, menuItemsPerPage: 800 },
  agency: { label: "Agency plan", pages: 5, blocksPerPage: 120, menuItemsPerPage: 800 },
};

/** How many sites one plan may hold. The plan price covers use, building and publishing, not the count. */
export const PLAN_SITE_CAP: Record<SitePlan, number> = { menu: 1, dynamic: 1, agency: 20 };

/**
 * Prices in EGP. `setup` is paid once and unlocks building and export.
 * `hosting` is charged only for publishing: every month a site stays live, and once for each republish after an edit.
 */
export const PLAN_PRICING_EGP: Record<SitePlan, { setup: number; hosting: number; from?: boolean }> = {
  menu: { setup: 699, hosting: 150 },
  dynamic: { setup: 2000, hosting: 300 },
  agency: { setup: 9999, hosting: 1000 },
};
/** Edits to a published site included each month, per plan. An extra edit costs EDIT_FEE_EGP. */
export const FREE_EDITS_PER_MONTH: Record<SitePlan, number> = { menu: 2, dynamic: 4, agency: 4 };
export const EDIT_FEE_EGP = 50;
export const ADDON_PRICES_EGP = { domain: 250, migration: 600 } as const;

export const isSitePlan = (v: unknown): v is SitePlan =>
  typeof v === "string" && (SITE_PLANS as string[]).includes(v);

/** A plan name from the database, with rows from before the two-plan reset (free, pro...) treated as the Menu plan. */
export const planOf = (v: unknown): SitePlan => (isSitePlan(v) ? v : "menu");

export const LIMITS = {
  heroTitle: 200,
  heroSubtitle: 500,
  heading: 200,
  paragraph: 5000,
  url: 2048,
  alt: 300,
  caption: 300,
  buttonLabel: 80,
  quote: 600,
  cite: 120,
  columnHeading: 120,
  columnText: 800,
  footer: 300,
  ctaTitle: 160,
  ctaText: 400,
  faqQ: 160,
  faqA: 800,
  faqItems: 8,
  statValue: 16,
  statLabel: 60,
  statItems: 4,
  galleryItems: 6,
  menuTitle: 120,
  menuCurrency: 8,
  menuCategories: 40,
  menuCategoryName: 60,
  menuItemsPerCategory: 120,
  menuItemName: 100,
  menuItemDescription: 300,
  menuItemPrice: 24,
  menuItemBadge: 24,
  contactTitle: 120,
  contactPhone: 30,
  contactAddress: 240,
  contactHours: 7,
  contactDay: 40,
  contactTime: 60,
  qrUrl: 200,
  pageTitle: 60,
  note: 1000,
  blocksPerPage: 200,
  pagesPerSite: 20,
} as const;

/**
 * Test phase: publishing is free, so no payment details or receipt are asked for.
 * Set to false to bring the setup fee and edit fee back (all the payment code is still in place).
 */
export const FREE_PUBLISHING = true;
