"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getSessionUser } from "@/lib/auth";
import { parseBlocks, uuidSchema } from "@/lib/schemas";
import { buildWizardPages, wizardSchema, type WizardInput } from "@/lib/wizard";
import type { PageDraft } from "@/lib/types/blocks";
import { getTemplate, blankPages } from "@/lib/templates";
import { slugify } from "@/lib/utils";
import { getStaticTemplate } from "@/puck/templates";
import { isTemplateKey, makeTemplateBlock, normalizeBiz } from "@/lib/template-site";
import { normalizeMenu } from "@/lib/template-extras";
import { loadPricing } from "@/lib/platform";
import { isSitePlan } from "@/lib/limits";
import { listSections, sampleMenuSection } from "@/lib/template-sections";

const createSiteSchema = z.object({
  name: z.string().trim().min(1, "Give your site a name.").max(80),
  slug: z.string().trim().max(80).optional(),
  template: z.string().min(1),
});

export type CreateSiteState = { error?: string; slug?: string };

export async function createSite(
  _prev: CreateSiteState,
  formData: FormData,
): Promise<CreateSiteState> {
  const parsed = createSiteSchema.safeParse({
    name: formData.get("name"),
    slug: formData.get("slug") || undefined,
    template: formData.get("template"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input." };
  }

  const user = await getSessionUser();
  if (!user) return { error: "You need to sign in." };

  const slug = fallbackSlug(parsed.data.name, parsed.data.slug ?? "");

  const template = getTemplate(parsed.data.template);
  return persistSite({
    ownerId: user.id,
    name: parsed.data.name,
    slug,
    templateKey: template.key,
    pages: blankPages(template),
  });
}

function fallbackSlug(name: string, wanted: string): string {
  const slug = slugify(wanted || name);
  return slug.length >= 2 ? slug : `site-${slug || Math.random().toString(36).slice(2, 7)}`;
}

async function persistSite(args: {
  ownerId: string;
  name: string;
  slug: string;
  templateKey: string;
  pages: PageDraft[];
}): Promise<CreateSiteState> {
  const supabase = await createClient();
  // Plan cap: the owner's best plan decides how many sites they may hold (5 / 10 / 20 by default).
  const owned = await supabase.from("sites").select("id, plan").eq("owner_id", args.ownerId);
  const rows = (owned.data ?? []) as { id: string; plan: string }[];
  const pr = await loadPricing();
  // Only a site with an active subscription raises the cap: choosing a plan alone must not.
  const ids = rows.map((r) => r.id);
  const active = ids.length ? await supabase.from("subscriptions").select("site_id").in("site_id", ids).eq("status", "active") : { data: [] };
  const paid = new Set(((active.data ?? []) as { site_id: string }[]).map((s) => s.site_id));
  const cap = Math.max(pr.plans.menu.sites, ...rows.filter((r) => paid.has(r.id) && isSitePlan(r.plan)).map((r) => pr.plans[r.plan as "menu"].sites));
  if (rows.length >= cap) return { error: `وصلت للحد الأقصى لباقتك (${cap} مواقع). رقّي الباقة لإضافة المزيد.` };
  let site: { id: string; slug: string } | null = null;
  let siteError: { code?: string; message: string } | null = null;
  for (let i = 0; i < 6 && !site; i++) {
    const slug = i === 0 ? args.slug : `${args.slug}-${Math.random().toString(36).slice(2, 6)}`;
    const res = await supabase
      .from("sites")
      .insert({
        owner_id: args.ownerId,
        name: args.name,
        slug,
        template_key: args.templateKey,
        description: null,
      })
      .select()
      .single();
    if (!res.error) {
      site = res.data;
      siteError = null;
    } else {
      siteError = res.error;
      if (res.error.code !== "23505") break;
    }
  }
  if (!site) return { error: siteError?.message ?? "Couldn't create the site." };

  const { error: pagesError } = await supabase.from("pages").insert(
    args.pages.map((p) => ({
      site_id: site.id,
      key: p.key,
      title: p.title,
      path: p.path,
      blocks: p.blocks,
    })),
  );

  if (pagesError) {
    // Don't leave a half-built, page-less site behind.
    await supabase.from("sites").delete().eq("id", site.id);
    return { error: "Couldn't set up the starting pages. Please try again." };
  }

  revalidatePath("/dashboard");
  return { slug: site.slug };
}

/**
 * Creates a site from the guided wizard. The client only sends the answers;
 * the blocks are generated and validated here, so they can't be tampered with.
 */
export async function createSiteFromWizard(input: WizardInput): Promise<CreateSiteState> {
  const parsed = wizardSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Some answers look invalid." };
  }

  const user = await getSessionUser();
  if (!user) return { error: "You need to sign in." };

  const data = parsed.data;
  const pages = buildWizardPages(data);
  for (const page of pages) {
    const checked = parseBlocks(page.blocks);
    if (!checked.ok) return { error: checked.error };
    page.blocks = checked.blocks;
  }

  return persistSite({
    ownerId: user.id,
    name: data.name,
    slug: fallbackSlug(data.name, data.slug),
    templateKey: `wizard-${data.type}`,
    pages,
  });
}

export async function deleteSite(siteId: string): Promise<{ error?: string }> {
  if (!uuidSchema.safeParse(siteId).success) return { error: "Unknown site." };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("sites")
    .delete()
    .eq("id", siteId)
    .select("id");
  if (error) return { error: error.message };
  if (!data?.length) return { error: "Site not found, or you don't own it." };
  revalidatePath("/dashboard");
  return {};
}

/** Creates a site from one of the ready-made templates. Content is re-validated and sanitised here. */
export async function createSiteFromTemplate(
  _prev: CreateSiteState,
  formData: FormData,
): Promise<CreateSiteState> {
  const parsed = createSiteSchema.safeParse({
    name: formData.get("name"),
    slug: formData.get("slug") || undefined,
    template: formData.get("template"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input." };
  const user = await getSessionUser();
  if (!user) return { error: "You need to sign in." };
  const tpl = getStaticTemplate(parsed.data.template);
  if (!tpl) return { error: "That template does not exist." };

  const pages: PageDraft[] = [];
  for (const pg of tpl.pages) {
    // Fresh ids per site so two sites never share block ids.
    const fresh = JSON.parse(JSON.stringify(pg.items), (k, v) =>
      k === "id" && typeof v === "string" ? `${v.split("-")[0]}-${Math.random().toString(36).slice(2, 9)}` : v,
    );
    const checked = parseBlocks(fresh);
    if (!checked.ok) return { error: checked.error };
    pages.push({ key: pg.key, title: pg.title, path: pg.path, blocks: checked.blocks });
  }
  return persistSite({
    ownerId: user.id,
    name: parsed.data.name,
    slug: fallbackSlug(parsed.data.name, parsed.data.slug ?? ""),
    templateKey: tpl.key,
    pages,
  });
}

/** A real menu replaces the template's own sample menu, which is hidden. */
function menuExtra(key: string, raw: unknown) {
  const menu = normalizeMenu(raw);
  if (!menu) return {};
  const sample = sampleMenuSection(key, listSections(key));
  return { menu, ...(sample !== null ? { sections: { hidden: [sample], order: [] } } : {}) };
}

const templateSiteSchema = z.object({
  templateKey: z.string().refine(isTemplateKey, "That template does not exist."),
  name: z.string().trim().min(1, "Give your site a name.").max(80),
  slug: z.string().trim().max(80).optional(),
  texts: z
    .record(z.string().regex(/^\d{1,4}$/), z.string().max(2000))
    .refine((o) => Object.keys(o).length <= 1500, "Too many edits."),
  images: z.record(z.string().regex(/^\d{1,4}$/), z.string().max(2048)).default({}),
  dir: z.enum(["ltr", "rtl"]).default("ltr"),
  menu: z.unknown().optional(),
  biz: z.object({ about: z.string().max(400).optional(), phone: z.string().max(40).optional(), address: z.string().max(200).optional() }).optional(),
});

/** Creates a site whose home page is a whole ready-made template, with the customer's own words already in it. */
export async function createTemplateSite(input: z.input<typeof templateSiteSchema>): Promise<CreateSiteState> {
  const parsed = templateSiteSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input." };
  const user = await getSessionUser();
  if (!user) return { error: "You need to sign in." };
  const d = parsed.data;
  const checked = parseBlocks([makeTemplateBlock(d.templateKey, d.texts, d.images, d.dir, { ...menuExtra(d.templateKey, d.menu), biz: normalizeBiz(d.biz) })]);
  if (!checked.ok) return { error: checked.error };
  return persistSite({
    ownerId: user.id,
    name: d.name,
    slug: fallbackSlug(d.name, d.slug ?? ""),
    templateKey: `html-${d.templateKey}`,
    pages: [{ key: "home", title: "Home", path: "/", blocks: checked.blocks }],
  });
}
