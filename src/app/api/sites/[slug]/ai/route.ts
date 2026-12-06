import { NextResponse } from "next/server";
import { getDb } from "@/lib/db/runtime";
import { getSecret } from "@/lib/secrets";
import { loadIntegrations } from "@/lib/site-integrations";

// Proxy for the owner's AI gateway. The visitor's page sends only a prompt; the owner's token stays on the server.
const CORS = { "access-control-allow-origin": "*", "access-control-allow-methods": "POST, OPTIONS", "access-control-allow-headers": "content-type" };
const MAX_PER_HOUR = 60;
const json = (b: unknown, status = 200) => NextResponse.json(b, { status, headers: CORS });

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS });
}

export async function POST(req: Request, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  if (!/^[a-z0-9][a-z0-9-]{0,62}$/.test(slug)) return json({ error: "Not found" }, 404);
  if (Number(req.headers.get("content-length") ?? 0) > 8_000) return json({ error: "Too large" }, 413);
  const db = await getDb();
  const site = (await db.all("SELECT id, plan FROM sites WHERE slug = ?", [slug]))[0];
  if (!site || site.plan !== "dynamic") return json({ error: "Not found" }, 404);
  const siteId = String(site.id);
  const ai = (await loadIntegrations(db, siteId)).find((i) => i.provider === "ai" && i.enabled);
  if (!ai) return json({ error: "Not found" }, 404);
  let prompt = "";
  try {
    prompt = String(((await req.json()) as { prompt?: unknown }).prompt ?? "").slice(0, 2000);
  } catch {}
  if (!prompt.trim()) return json({ error: "Send { prompt }" }, 400);

  const since = new Date(Date.now() - 3600_000).toISOString();
  const n = Number((await db.all("SELECT COUNT(*) AS n FROM site_records WHERE site_id = ? AND collection = '_ai' AND created_at > ?", [siteId, since]))[0]?.n ?? 0);
  if (n >= MAX_PER_HOUR) return json({ error: "Too many requests, try again later" }, 429);
  await db.run("INSERT INTO site_records (id, site_id, collection, data) VALUES (?, ?, '_ai', '{}')", [crypto.randomUUID(), siteId]);

  const raw = await getSecret(db, siteId, "ai");
  if (!raw) return json({ error: "AI gateway is not configured" }, 503);
  const { url, token } = JSON.parse(raw) as { url: string; token: string };
  const endpoint = /\/chat\/completions$/.test(url) ? url : url + "/chat/completions";
  try {
    const r = await fetch(endpoint, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
      body: JSON.stringify({ model: ai.config.model || undefined, messages: [{ role: "user", content: prompt }], max_tokens: 500 }),
    });
    const d = (await r.json().catch(() => ({}))) as { choices?: { message?: { content?: string } }[] };
    if (!r.ok) return json({ error: "Gateway error" }, 502);
    return json({ text: String(d.choices?.[0]?.message?.content ?? "") });
  } catch {
    return json({ error: "Gateway unreachable" }, 502);
  }
}
