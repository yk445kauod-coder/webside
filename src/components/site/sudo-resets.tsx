"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { issueResetLink } from "@/app/(auth)/reset-actions";

export interface ResetRow { id: string; email: string; status: string; created_at: string }

export function SudoResets({ rows }: { rows: ResetRow[] }) {
  const [links, setLinks] = useState<Record<string, string>>({});
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  if (!rows.length) return null;
  async function issue(id: string) {
    setBusy(id);
    setErr(null);
    try {
      const r = await issueResetLink(id);
      if (r.ok && r.link) setLinks((l) => ({ ...l, [id]: r.link as string }));
      else setErr(r.error ?? "Failed.");
    } catch {
      setErr("Failed.");
    }
    setBusy(null);
  }
  return (
    <section className="rounded-2xl border border-copper bg-surface p-4">
      <h2 className="ws-h2 mb-2">Password reset requests</h2>
      {err ? <p role="alert" className="mb-2 text-sm text-danger">{err}</p> : null}
      <ul className="divide-y divide-line">
        {rows.map((r) => (
          <li key={r.id} className="flex flex-col gap-2 py-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="truncate font-mono text-sm">{r.email}</span>
              <Button variant="secondary" loading={busy === r.id} disabled={busy !== null} onClick={() => issue(r.id)}>
                {links[r.id] || r.status === "issued" ? "New link" : "Create link"}
              </Button>
            </div>
            {links[r.id] ? <input readOnly dir="ltr" value={links[r.id]} onFocus={(e) => e.currentTarget.select()} aria-label="Reset link" className="min-h-11 w-full rounded-xl border border-line px-3 font-mono text-xs" /> : null}
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-muted">The link works once for one hour. Send it to the user yourself.</p>
    </section>
  );
}
