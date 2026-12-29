import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/utils";
import { getDb } from "@/lib/db/runtime";
import { TIERS } from "@/lib/account-plans";
import { changeTier } from "./actions";
import { SudoResets, type ResetRow } from "@/components/site/sudo-resets";

export const metadata: Metadata = { title: "Users · SUDO" };

export default async function SudoUsersPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = "" } = await searchParams;
  const needle = q.trim().toLowerCase().slice(0, 80);
  const supabase = await createClient();
  const [{ data: profiles }, { data: sites }] = await Promise.all([
    supabase.from("profiles").select("id, email, created_at").order("created_at", { ascending: false }).limit(500),
    supabase.from("sites").select("id, name, slug, owner_id, plan"),
  ]);
  let resets: ResetRow[] = [];
  try {
    resets = (await (await getDb()).all("SELECT id, email, status, created_at FROM password_resets WHERE status <> 'used' ORDER BY created_at DESC LIMIT 30", [])) as unknown as ResetRow[];
  } catch {}
  const tierRows = await (await getDb()).all("SELECT user_id, tier FROM account_plans", []).catch(() => []);
  const tiers = new Map(tierRows.map((r) => [String(r.user_id), String(r.tier)]));
  const siteList = (sites ?? []) as { id: string; name: string; slug: string; owner_id: string; plan: string }[];
  const users = ((profiles ?? []) as { id: string; email: string; created_at: string }[]).filter((u) => !needle || (u.email ?? "").toLowerCase().includes(needle));

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="ws-h1">Users</h1>
        <p className="mt-1 text-muted">{users.length} account{users.length === 1 ? "" : "s"}{needle ? ` matching “${needle}”` : ""}.</p>
      </div>
      <SudoResets rows={resets} />
      <form className="flex gap-2" role="search">
        <input name="q" defaultValue={q} placeholder="Search by email" aria-label="Search users" className="h-11 min-w-0 flex-1 rounded-xl border border-line bg-surface px-4 text-sm" />
        <button className="h-11 rounded-xl bg-ink px-5 text-sm font-medium text-white">Search</button>
      </form>
      <ul className="flex flex-col gap-3">
        {users.map((u) => {
          const mine = siteList.filter((s) => s.owner_id === u.id);
          return (
            <li key={u.id} className="rounded-2xl border border-line bg-surface p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="truncate font-mono text-sm">{u.email}</p>
                <span className="text-xs text-muted">joined {formatDate(u.created_at)}</span>
              </div>
              <form action={changeTier} className="mt-2 flex items-center gap-2">
                <input type="hidden" name="userId" value={u.id} />
                <select name="tier" defaultValue={tiers.get(u.id) ?? "starter"} aria-label={`Plan for ${u.email}`} className="h-11 rounded-xl border border-line bg-surface px-3 text-sm">
                  {TIERS.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
                <button className="h-11 rounded-xl border border-line px-4 text-sm font-medium">Save plan</button>
              </form>
              {mine.length ? (
                <ul className="mt-2 flex flex-wrap gap-2">
                  {mine.map((s) => (
                    <li key={s.id}>
                      <Badge>{s.name} · {s.plan}</Badge>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-sm text-muted">No sites yet.</p>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
