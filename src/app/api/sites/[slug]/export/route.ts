import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getSessionUser } from "@/lib/auth";
import { renderSite } from "@/lib/publish/render";
import { extractImages } from "@/lib/publish/assets";
import { canExport, type SubRow } from "@/lib/billing";
import { getDb } from "@/lib/db/runtime";
import { listOrders } from "@/lib/account-orders";
import { folderExport, singleHtml } from "@/lib/export-site";
import { getDb } from "@/lib/db/runtime";
import { injectIntegrations, integrationScriptFor } from "@/lib/site-integrations";
import { zipStore } from "@/lib/zip";
import type { SiteSnapshot } from "@/lib/types/blocks";

export const dynamic = "force-dynamic";

const text = (status: number, msg: string) => new NextResponse(msg, { status, headers: { "content-type": "text/plain; charset=utf-8" } });

/** GET /api/sites/<slug>/export?format=html|zip|json (json = file list, used by the browser-side GitHub push). Owner only. Always exports the latest saved pages. */
export async function GET(req: NextRequest, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  const user = await getSessionUser();
  if (!user) return text(401, "سجّل دخولك الأول.");
  const fmt = req.nextUrl.searchParams.get("format");
  const format = fmt === "zip" ? "zip" : fmt === "json" ? "json" : "html";

  const supabase = await createClient();
  const { data: site } = await supabase.from("sites").select("id, name, slug").eq("slug", slug).eq("owner_id", user.id).maybeSingle();
  if (!site) return text(404, "الموقع مش موجود.");

  const [{ data: enforced }, { data: subs }, { data: pages }] = await Promise.all([
    supabase.from("settings").select("value").eq("key", "billing_enforced").maybeSingle(),
    supabase.from("subscriptions").select("status").eq("site_id", site.id),
    supabase.from("pages").select("key, title, path, blocks").eq("site_id", site.id).order("created_at", { ascending: true }),
  ]);
  const paidPackage = (await listOrders(await getDb(), user.id)).some((o) => o.status === "active");
  if (!paidPackage && !canExport(enforced?.value === true || enforced?.value === "true", (subs ?? []) as Pick<SubRow, "status">[])) {
    return text(402, "التصدير بيتفتح بعد دفع الباقة.");
  }
  if (!pages?.length) return text(400, "الموقع لسه فاضي.");

  const snapshot: SiteSnapshot = {};
  for (const p of pages) snapshot[p.key] = { title: p.title, path: p.path, blocks: p.blocks };
  const origin = (process.env.PUBLIC_SITES_ORIGIN || "https://web-side.pages.dev").replace(/\/+$/, "");
  // The single-file export keeps photos inline (base64); folder/zip exports get real files in assets/.
  const extracted = format === "html" ? { pages: snapshot, assets: [] as { path: string; content: string; encoding?: "base64" }[] } : await extractImages(site.slug, snapshot);
  if ("error" in extracted) return text(400, extracted.error);
  const rendered = renderSite(site.slug, site.name, extracted.pages, origin);
  if ("error" in rendered) return text(400, rendered.error);

  const files = injectIntegrations(rendered.files, await integrationScriptFor(await getDb(), site.id as string, site.slug, origin));

  // Pages built from blocks link the shared stylesheet; bundle it so the export works offline.
  let css = "";
  if (files.some((f) => f.content.includes("/_site/site.css"))) {
    try {
      const r = await fetch(new URL("/_site/site.css", req.url));
      if (r.ok) css = await r.text();
    } catch {}
  }

  if (format === "html") {
    return new NextResponse(singleHtml(files, site.slug, css), {
      headers: { "content-type": "text/html; charset=utf-8", "content-disposition": `attachment; filename="${site.slug}.html"` },
    });
  }
  const assets = extracted.assets.map((a) => ({ path: a.path.replace(`sites/${site.slug}/`, ""), content: a.content, encoding: "base64" as const }));
  if (format === "json") return NextResponse.json({ files: [...folderExport(files, site.slug, css), ...assets] });
  const unb64 = (b: string) => Uint8Array.from(atob(b), (c) => c.charCodeAt(0));
  const zip = zipStore([
    ...folderExport(files, site.slug, css).map((f) => ({ path: f.path, data: f.content })),
    ...assets.map((a) => ({ path: a.path, data: unb64(a.content) })),
  ]);
  return new NextResponse(zip as unknown as BodyInit, {
    headers: { "content-type": "application/zip", "content-disposition": `attachment; filename="${site.slug}.zip"` },
  });
}
