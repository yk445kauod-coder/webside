import { NextResponse } from "next/server";
import { getDb } from "@/lib/db/runtime";
import { loadIntegrations } from "@/lib/site-integrations";

// Cloudflare D1 collections for Dynamic-plan sites: a published page can add records (forms, bookings,
// reviews) and, if the owner allows it, read them back. Hosted in WebSide's own D1.

const CORS = { "access-control-allow-origin": "*", "access-control-allow-methods": "GET, POST, OPTIONS", "access-control-allow-headers": "content-type" };
const MAX_PER_HOUR = 60;
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: CORS });

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS });
}

async function context(slug: string, collection: string) {
  if (!/^[a-z0-9][a-z0-9-]{0,62}$/.test(slug) || !/^[a-z][a-z0-9_]{0,30}$/.test(collection)) return { error: json({ error: "Unknown collection" }, 404) };
  const db = await getDb();
  const site = (await db.all("SELECT id, plan FROM sites WHERE slug = ?", [slug]))[0];
  if (!site || site.plan !== "dynamic") return { error: json({ error: "Unknown collection" }, 404) };
  const d1 = (await loadIntegrations(db, String(site.id))).find((i) => i.provider === "d1" && i.enabled);
  if (!d1 || !(d1.config.collections ?? "").split(",").includes(collection)) return { error: json({ error: "Unknown collection" }, 404) };
  return { db, siteId: String(site.id), publicRead: d1.config.publicRead === "yes" };
}

export async function GET(_req: Request, ctx: { params: Promise<{ slug: string; collection: string }> }) {
  const { slug, collection } = await ctx.params;
  const c = await context(slug, collection);
  if ("error" in c) return c.error;
  if (!c.publicRead) return json({ error: "Reading is not enabled for this collection" }, 403);
  const rows = await c.db.all("SELECT id, data, created_at FROM site_records WHERE site_id = ? AND collection = ? ORDER BY created_at DESC LIMIT 100", [c.siteId, collection]);
  return json({ records: rows.map((r) => ({ id: r.id, created_at: r.created_at, ...(JSON.parse(String(r.data)) as object) })) });
}

export async function POST(req: Request, ctx: { params: Promise<{ slug: string; collection: string }> }) {
  const { slug, collection } = await ctx.params;
  if (Number(req.headers.get("content-length") ?? 0) > 20_000) return json({ error: "Too large" }, 413);
  const c = await context(slug, collection);
  if ("error" in c) return c.error;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return json({ error: "Bad JSON" }, 400);
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) return json({ error: "Send a JSON object" }, 400);
  const data: Record<string, string | number | boolean> = {};
  for (const [k, v] of Object.entries(body as Record<string, unknown>).slice(0, 30)) {
    if (!/^[\w .-]{1,40}$/.test(k) || k === "id" || k === "created_at") continue;
    if (typeof v === "string") data[k] = v.slice(0, 2000);
    else if (typeof v === "number" || typeof v === "boolean") data[k] = v;
  }
  if (!Object.keys(data).length) return json({ error: "Empty record" }, 400);
  const since = new Date(Date.now() - 3600_000).toISOString();
  const n = Number((await c.db.all("SELECT COUNT(*) AS n FROM site_records WHERE site_id = ? AND collection = ? AND created_at > ?", [c.siteId, collection, since]))[0]?.n ?? 0);
  if (n >= MAX_PER_HOUR) return json({ error: "Too many records, try again later" }, 429);
  const id = crypto.randomUUID();
  await c.db.run("INSERT INTO site_records (id, site_id, collection, data) VALUES (?, ?, ?, ?)", [id, c.siteId, collection, JSON.stringify(data)]);
  return json({ ok: true, id });
}
