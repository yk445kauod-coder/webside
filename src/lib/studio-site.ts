// Publishing a Studio project, its menu, and the orders it receives.
import type { Db } from "@/lib/db/query";
import { bundle, type Files } from "@/lib/studio";

export interface MenuItem { cat: string; name: string; price: number }
export interface StudioSite { owner_id: string; slug: string; files: Files; menu: MenuItem[]; phone: string }
export interface StudioOrder { id: string; items: { name: string; qty: number; price: number }[]; total: number; contact: string; status: string; created_at: string }
export const ORDER_STATUS = ["new", "preparing", "done", "cancelled"] as const;

export const isSlug = (v: string) => /^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])$/.test(v);

/** One item per line: category | name | price */
export function parseMenu(text: string): MenuItem[] {
  return text.split("\n").flatMap((line) => {
    const [cat, name, price] = line.split("|").map((p) => p.trim());
    const n = Math.round(Number(price || 0));
    return cat && name && Number.isFinite(n) && n >= 0 ? [{ cat: cat.slice(0, 60), name: name.slice(0, 80), price: n }] : [];
  }).slice(0, 300);
}
export const menuText = (menu: MenuItem[]) => menu.map((i) => `${i.cat} | ${i.name} | ${i.price}`).join("\n");

/** Prices always come from the stored menu, never from the visitor. */
export function priceOrder(menu: MenuItem[], items: unknown) {
  if (!Array.isArray(items) || !items.length || items.length > 40) return null;
  const lines: { name: string; qty: number; price: number }[] = [];
  for (const it of items as { name?: unknown; qty?: unknown }[]) {
    const found = menu.find((m) => m.name === it?.name);
    const qty = Number(it?.qty);
    if (!found || !Number.isInteger(qty) || qty < 1 || qty > 50) return null;
    lines.push({ name: found.name, qty, price: found.price });
  }
  return { lines, total: lines.reduce((s, l) => s + l.qty * l.price, 0) };
}

export function publishedHtml(site: Pick<StudioSite, "slug" | "files" | "menu" | "phone">, origin: string): string {
  const config = { phone: site.phone, menu: site.menu.length ? site.menu : undefined, orderUrl: `${origin}/api/studio/${site.slug}/order` };
  const script = `<script>window.WEBBY=${JSON.stringify(config).replace(/</g, "\\u003c")}</script>`;
  const html = bundle(site.files);
  return /<head[^>]*>/i.test(html) ? html.replace(/<head[^>]*>/i, (m) => m + script) : script + html;
}

const toSite = (row: Record<string, unknown> | undefined): StudioSite | null =>
  row ? { owner_id: String(row.owner_id), slug: String(row.slug), phone: String(row.phone), files: JSON.parse(String(row.files)), menu: JSON.parse(String(row.menu)) } : null;

export const siteByOwner = async (db: Db, ownerId: string) => toSite((await db.all("SELECT * FROM studio_sites WHERE owner_id = ?", [ownerId]))[0]);
export const siteBySlug = async (db: Db, slug: string) => toSite((await db.all("SELECT * FROM studio_sites WHERE slug = ?", [slug]))[0]);

export async function listStudioOrders(db: Db, ownerId: string): Promise<StudioOrder[]> {
  const rows = await db.all("SELECT * FROM studio_orders WHERE owner_id = ? ORDER BY created_at DESC LIMIT 100", [ownerId]);
  return rows.map((r) => ({ ...r, items: JSON.parse(String(r.items)) })) as unknown as StudioOrder[];
}
