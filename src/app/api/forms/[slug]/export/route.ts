import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getDb } from "@/lib/db/runtime";
import { toCsv } from "@/lib/forms";

export async function GET(_req: Request, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  const user = await getSessionUser();
  if (!user) return new NextResponse("Sign in", { status: 401 });
  const db = await getDb();
  const rows = await db.all(
    "SELECT m.data AS data, m.created_at AS created_at FROM form_messages m JOIN sites s ON s.id = m.site_id WHERE s.slug = ? AND s.owner_id = ? ORDER BY m.created_at DESC LIMIT 5000",
    [slug, user.id],
  );
  const csv = toCsv(rows.map((r) => ({ created_at: String(r.created_at), data: JSON.parse(String(r.data)) as Record<string, string> })));
  return new NextResponse(csv, { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="${slug}-messages.csv"` } });
}
