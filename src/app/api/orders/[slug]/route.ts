import { NextResponse } from "next/server";
import { getDb } from "@/lib/db/runtime";
import { cleanOrder, MAX_ORDERS_PER_HOUR } from "@/lib/orders";

const CORS = { "access-control-allow-origin": "*", "access-control-allow-methods": "POST, OPTIONS", "access-control-allow-headers": "content-type" };
export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS });
}

export async function POST(req: Request, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  const fail = (status: number, error: string) => NextResponse.json({ ok: false, error }, { status, headers: CORS });
  if (!/^[a-z0-9][a-z0-9-]{0,62}$/.test(slug)) return fail(404, "Unknown site");
  if (Number(req.headers.get("content-length") ?? 0) > 20_000) return fail(413, "Too large");
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return fail(400, "Bad request");
  }
  const order = cleanOrder(body);
  if (!order) return fail(400, "Invalid order");
  const db = await getDb();
  const site = (await db.all("SELECT id FROM sites WHERE slug = ?", [slug]))[0];
  if (!site) return fail(404, "Unknown site");
  const since = new Date(Date.now() - 3600_000).toISOString();
  const n = Number((await db.all("SELECT COUNT(*) AS n FROM orders WHERE site_id = ? AND created_at > ?", [String(site.id), since]))[0]?.n ?? 0);
  if (n >= MAX_ORDERS_PER_HOUR) return fail(429, "Too many orders, try again later");
  // Per visitor, so one person cannot use up the whole site's hourly allowance.
  const visitor = `order:${site.id}:${req.headers.get("cf-connecting-ip") ?? "unknown"}`;
  const mine = Number((await db.all("SELECT COUNT(*) AS n FROM rate_hits WHERE key = ? AND at > ?", [visitor, since]))[0]?.n ?? 0);
  if (mine >= 5) return fail(429, "Too many orders, try again later");
  await db.run("INSERT INTO rate_hits (key, at) VALUES (?, ?)", [visitor, new Date().toISOString()]);
  await db.run("DELETE FROM rate_hits WHERE at < ?", [since]);
  await db.run("INSERT INTO orders (id, site_id, customer, phone, address, note, items, total) VALUES (?, ?, ?, ?, ?, ?, ?, ?)", [
    crypto.randomUUID(), String(site.id), order.customer, order.phone, order.address, order.note, JSON.stringify(order.items), order.total,
  ]);
  return NextResponse.json({ ok: true }, { headers: CORS });
}
