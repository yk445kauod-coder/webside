// Subscription rules shared by the customer page, SUDO and the publish check.
// Payments are manual for now: the owner sends money, SUDO approves, the period starts.
import { PLAN_PRICING_EGP, type SitePlan } from "@/lib/limits";

export const PERIOD_DAYS = 30;
export type SubStatus = "pending" | "active" | "rejected" | "cancelled";

export interface SubRow {
  id: string;
  site_id: string;
  plan: SitePlan;
  status: SubStatus;
  amount_egp: number;
  payment_method: string | null;
  payment_reference: string | null;
  note: string | null;
  period_start: string | null;
  period_end: string | null;
  reviewed_at: string | null;
  created_at: string;
}

export const monthlyPrice = (plan: SitePlan) => PLAN_PRICING_EGP[plan].hosting;

export function addDays(iso: string, days: number): string {
  return new Date(new Date(iso).getTime() + days * 86400000).toISOString();
}

/** An approved subscription whose period has ended counts as expired. */
export function isLive(s: Pick<SubRow, "status" | "period_end">, now = Date.now()): boolean {
  return s.status === "active" && !!s.period_end && new Date(s.period_end).getTime() > now;
}

export function daysLeft(s: Pick<SubRow, "period_end">, now = Date.now()): number {
  if (!s.period_end) return 0;
  return Math.max(0, Math.ceil((new Date(s.period_end).getTime() - now) / 86400000));
}

/** The subscription that currently decides what the site may do (the live one with the latest end). */
export function currentSub<T extends Pick<SubRow, "status" | "period_end">>(subs: T[], now = Date.now()): T | null {
  const live = subs.filter((s) => isLive(s, now));
  if (!live.length) return null;
  return live.reduce((a, b) => (new Date(a.period_end!).getTime() >= new Date(b.period_end!).getTime() ? a : b));
}

/** When approving, a renewal stacks on the end of a still-running period instead of wasting paid days. */
export function nextPeriod(existingEnd: string | null, now = new Date().toISOString()): { start: string; end: string } {
  const start = existingEnd && new Date(existingEnd) > new Date(now) ? existingEnd : now;
  return { start, end: addDays(start, PERIOD_DAYS) };
}

export function canPublish(enforced: boolean, subs: Pick<SubRow, "status" | "period_end">[], now = Date.now()): boolean {
  return !enforced || currentSub(subs, now) !== null;
}

export const STATUS_AR: Record<SubStatus | "expired", string> = {
  pending: "في انتظار المراجعة",
  active: "فعّال",
  rejected: "مرفوض",
  cancelled: "ملغي",
  expired: "منتهي",
};

/** Export is part of the one-time plan fee: allowed when billing is off, or once any payment was approved for the site. */
export function canExport(enforced: boolean, subs: Pick<SubRow, "status">[]): boolean {
  return !enforced || subs.some((s) => s.status === "active");
}
