import { NextResponse } from "next/server";
import { getSessionUser, isSudoUser } from "@/lib/auth";
import { getDb } from "@/lib/db/runtime";
import { TIER_LIMITS, accountTier, refundUsage, takeUsage } from "@/lib/account-plans";

// The only way to the AI router: it checks the session and charges the account's monthly credits.
const ROUTER = process.env.NEXT_PUBLIC_AI_ROUTER_URL || "https://webside-ai-router.yk445kauod.workers.dev";
const MAX_BODY = 160_000;
const json = (body: unknown, status: number) => NextResponse.json(body, { status });

export async function POST(req: Request) {
  const origin = req.headers.get("origin");
  // "null" is the origin of a sandboxed preview frame.
  if (!origin || origin === "null" || new URL(origin).host !== req.headers.get("host")) return json({ error: "origin" }, 403);
  const user = await getSessionUser();
  if (!user) return json({ error: "sign in" }, 401);
  const text = await req.text();
  if (text.length > MAX_BODY) return json({ error: "too large" }, 413);
  let body: { mode?: string; messages?: { role?: string }[] };
  try {
    body = JSON.parse(text);
  } catch {
    return json({ error: "bad json" }, 400);
  }

  const db = await getDb();
  const credits = TIER_LIMITS[await accountTier(db, user.id)].credits;
  // One credit per request. Tool-result follow-ups of the same request are not charged, but are capped.
  const followUp = body.mode === "agent" && body.messages?.at(-1)?.role === "tool";
  const limit = (await isSudoUser()) ? null : followUp ? credits * 4 : credits;
  const charge = await takeUsage(db, user.id, followUp ? "ai_step" : "ai", limit);
  if (!charge) return json({ error: "credits" }, 402);

  try {
    const res = await fetch(ROUTER, {
      method: "POST",
      headers: { "content-type": "application/json", "x-router-key": process.env.AI_ROUTER_KEY ?? "", "x-visitor": user.id },
      body: text,
      signal: AbortSignal.timeout(body.mode === "studio" ? 55_000 : 45_000),
    });
    if (!res.ok) {
      await refundUsage(db, charge);
      return json({ error: "unavailable" }, res.status === 429 ? 429 : 503);
    }
    return new NextResponse(res.body, { status: 200, headers: { "content-type": "application/json; charset=utf-8" } });
  } catch {
    await refundUsage(db, charge);
    return json({ error: "unavailable" }, 503);
  }
}
