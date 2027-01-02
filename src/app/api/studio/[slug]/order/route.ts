import { NextResponse } from "next/server";
import { getDb } from "@/lib/db/runtime";
import { priceOrder, siteBySlug } from "@/lib/studio-site";

// Public and cookie-less: the published page runs in a sandbox, so its origin is "null".
const json = (body: unknown, status: number) => NextResponse.json(body, { status, headers: { "access-control-allow-origin": "*" } });

export async function POST(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const db = await getDb();
  const site = await siteBySlug(db, (await params).slug);
  if (!site) return json({ error: "not found" }, 404);
  const text = await req.text();
  if (text.length > 5000) return json({ error: "too large" }, 413);
  let body: { items?: unknown; contact?: unknown };
  try {
    body = JSON.parse(text);
  } catch {
    return json({ error: "bad json" }, 400);
  }
  const contact = String(body?.contact ?? "").trim().slice(0, 200);
  const order = priceOrder(site.menu, body?.items);
  if (!order || contact.length < 3) return json({ error: "invalid order" }, 400);

  const since = new Date(Date.now() - 3_600_000).toISOString();
  const key = `studio:${site.owner_id}:${req.headers.get("cf-connecting-ip") ?? "unknown"}`;
  const recent = Number((await db.all("SELECT COUNT(*) AS n FROM rate_hits WHERE key = ? AND at > ?", [key, since]))[0]?.n ?? 0);
  if (recent >= 5) return json({ error: "too many orders" }, 429);
  await db.run("INSERT INTO rate_hits (key, at) VALUES (?, ?)", [key, new Date().toISOString()]);
  await db.run("INSERT INTO studio_orders (id, owner_id, items, total, contact) VALUES (?, ?, ?, ?, ?)", [crypto.randomUUID(), site.owner_id, JSON.stringify(order.lines), order.total, contact]);
  return json({ ok: true, total: order.total }, 200);
}
