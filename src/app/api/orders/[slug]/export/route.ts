import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getDb } from "@/lib/db/runtime";
import { csvCell } from "@/lib/forms";
import type { OrderLine } from "@/lib/orders";

export async function GET(_req: Request, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  const user = await getSessionUser();
  if (!user) return new NextResponse("Sign in", { status: 401 });
  const db = await getDb();
  const rows = await db.all(
    "SELECT o.* FROM orders o JOIN sites s ON s.id = o.site_id WHERE s.slug = ? AND s.owner_id = ? ORDER BY o.created_at DESC LIMIT 5000",
    [slug, user.id],
  );
  const lines = [["date", "status", "customer", "phone", "address", "note", "items", "total"].join(",")];
  for (const r of rows) {
    const items = (JSON.parse(String(r.items)) as OrderLine[]).map((l) => `${l.q} x ${l.n}`).join(" + ");
    lines.push([r.created_at, r.status, r.customer, r.phone, r.address ?? "", r.note ?? "", items, r.total].map((v) => csvCell(String(v))).join(","));
  }
  return new NextResponse("﻿" + lines.join("\r\n"), { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="${slug}-orders.csv"` } });
}
