// Visitor orders from a published menu: validated here, stored per site in D1, managed from the dashboard.

export const ORDER_STATUSES = ["new", "ready", "done", "cancelled"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];
export const MAX_ORDER_LINES = 60;
export const MAX_ORDERS_PER_HOUR = 40;

export interface OrderLine { n: string; q: number; p: number }
export interface CleanOrder { customer: string; phone: string; address: string; note: string; items: OrderLine[]; total: number }

const s = (v: unknown, n: number) => (typeof v === "string" ? v.trim().slice(0, n) : "");

/** Validates a posted order; the total is recomputed here, never trusted from the browser. Returns null when unusable. */
export function cleanOrder(raw: unknown): CleanOrder | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  const customer = s(o.name, 80);
  const phone = s(o.phone, 30);
  if (!customer || phone.replace(/\D/g, "").length < 7) return null;
  const items: OrderLine[] = [];
  for (const it of Array.isArray(o.items) ? o.items.slice(0, MAX_ORDER_LINES) : []) {
    if (!it || typeof it !== "object") continue;
    const i = it as Record<string, unknown>;
    const n = s(i.n, 120);
    const q = Math.round(Number(i.q));
    const p = Number(i.p);
    if (!n || !Number.isFinite(q) || q < 1 || q > 99 || !Number.isFinite(p) || p < 0 || p > 1_000_000) continue;
    items.push({ n, q, p: Math.round(p * 100) / 100 });
  }
  if (!items.length) return null;
  const total = Math.round(items.reduce((t, l) => t + l.p * l.q, 0) * 100) / 100;
  return { customer, phone, address: s(o.address, 200), note: s(o.note, 400), items, total };
}

export const isOrderStatus = (v: unknown): v is OrderStatus => typeof v === "string" && (ORDER_STATUSES as readonly string[]).includes(v);
