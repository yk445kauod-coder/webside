import { NextResponse } from "next/server";
import { getDb } from "@/lib/db/runtime";
import { cleanFields, MAX_PER_HOUR } from "@/lib/forms";

const CORS = { "access-control-allow-origin": "*", "access-control-allow-methods": "POST, OPTIONS", "access-control-allow-headers": "content-type" };

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS });
}

const thanks = (ar: boolean, back: string) =>
  new NextResponse(
    `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${ar ? "تم" : "Sent"}</title><body style="font-family:system-ui,sans-serif;display:grid;place-items:center;min-height:100vh;margin:0;text-align:center" dir="${ar ? "rtl" : "ltr"}"><div><h1>${ar ? "وصلتنا رسالتك. شكراً!" : "Thanks, we got your message."}</h1>${back ? `<p><a href="${back}">${ar ? "رجوع للموقع" : "Back to the site"}</a></p>` : ""}</div></body>`,
    { status: 200, headers: { "content-type": "text/html; charset=utf-8", ...CORS } },
  );

export async function POST(req: Request, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  const wantsJson = (req.headers.get("accept") ?? "").includes("application/json");
  const fail = (status: number, error: string) => (wantsJson ? NextResponse.json({ ok: false, error }, { status, headers: CORS }) : new NextResponse(error, { status, headers: CORS }));
  if (!/^[a-z0-9][a-z0-9-]{0,62}$/.test(slug)) return fail(404, "Unknown site");
  const len = Number(req.headers.get("content-length") ?? 0);
  if (len > 20_000) return fail(413, "Too large");

  let pairs: [string, unknown][] = [];
  const type = req.headers.get("content-type") ?? "";
  try {
    if (type.includes("application/json")) pairs = Object.entries((await req.json()) as Record<string, unknown>);
    else pairs = [...(await req.formData()).entries()] as [string, unknown][];
  } catch {
    return fail(400, "Bad form");
  }
  // Bots fill every field: a hidden "_gotcha" or "website" trap field with a value means drop it silently.
  const trap = pairs.some(([k, v]) => (k === "_gotcha" || k === "website") && typeof v === "string" && v.trim());
  const data = cleanFields(pairs);
  if (!Object.keys(data).length) return fail(400, "Empty form");

  const db = await getDb();
  const site = (await db.all("SELECT id FROM sites WHERE slug = ?", [slug]))[0];
  if (!site) return fail(404, "Unknown site");
  const ar = /[؀-ۿ]/.test(Object.values(data).join(" "));
  const referer = req.headers.get("referer") ?? "";
  const back = /^https?:\/\//.test(referer) ? referer.replace(/"/g, "") : "";
  if (!trap) {
    const since = new Date(Date.now() - 3600_000).toISOString();
    const n = Number((await db.all("SELECT COUNT(*) AS n FROM form_messages WHERE site_id = ? AND created_at > ?", [String(site.id), since]))[0]?.n ?? 0);
    if (n >= MAX_PER_HOUR) return fail(429, "Too many messages, try again later");
    await db.run("INSERT INTO form_messages (id, site_id, data, source) VALUES (?, ?, ?, ?)", [crypto.randomUUID(), String(site.id), JSON.stringify(data), back.slice(0, 300)]);
  }
  return wantsJson ? NextResponse.json({ ok: true }, { headers: CORS }) : thanks(ar, back);
}
