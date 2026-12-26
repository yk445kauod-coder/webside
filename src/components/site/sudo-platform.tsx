"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { savePricing, saveMethods, saveIntegrations } from "@/app/sudo/platform/actions";
import { SITE_PLANS, PLAN_LIMITS, type SitePlan } from "@/lib/limits";
import type { Pricing } from "@/lib/pricing";
import { METHOD_KINDS, type PaymentMethod } from "@/lib/pay-config";
import { INTEGRATION_TYPES, type Integration } from "@/lib/integrations";

type Result = { ok: boolean; error?: string };
const inputCls = "min-h-11 w-full rounded-xl border border-line bg-surface px-3 text-base";

export function PlatformForms(props: { pricing: Pricing; methods: PaymentMethod[]; integrations: Integration[] }) {
  const router = useRouter();
  const [pr, setPr] = useState<Pricing>(props.pricing);
  const [methods, setMethods] = useState<PaymentMethod[]>(props.methods);
  const [ints, setInts] = useState<Integration[]>(props.integrations);
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function run(key: string, fn: () => Promise<Result>) {
    setBusy(key);
    setMsg(null);
    let res: Result;
    try {
      res = await fn();
    } catch {
      res = { ok: false, error: "Could not save. Try again." };
    }
    setBusy(null);
    setMsg({ ok: res.ok, text: res.ok ? "Saved." : (res.error ?? "Something went wrong.") });
    if (res.ok) router.refresh();
  }

  const setPlan = (p: SitePlan, patch: Partial<Pricing["plans"][SitePlan]>) => setPr((s) => ({ ...s, plans: { ...s.plans, [p]: { ...s.plans[p], ...patch } } }));
  const num = (v: string) => (v === "" ? 0 : Number(v));

  return (
    <div className="flex max-w-3xl flex-col gap-8">
      {msg ? (
        <p role="status" className={`rounded-xl border px-4 py-2 text-sm ${msg.ok ? "border-success text-success" : "border-danger text-danger"}`}>
          {msg.text}
        </p>
      ) : null}

      <section className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-5">
        <h2 className="ws-h2">Pricing (EGP)</h2>
        {SITE_PLANS.map((p) => {
          const c = pr.plans[p];
          return (
            <div key={p} className="flex flex-col gap-3 rounded-xl border border-line p-4">
              <h3 className="font-semibold">{PLAN_LIMITS[p].label}</h3>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Setup fee" value={String(c.setup)} onChange={(v) => setPlan(p, { setup: num(v) })} />
                <Field label="Hosting / republish fee" value={String(c.hosting)} onChange={(v) => setPlan(p, { hosting: num(v) })} />
                <Field label="Site cap" value={String(c.sites)} onChange={(v) => setPlan(p, { sites: num(v) })} />
                <Field label="Free edits per month" value={String(c.freeEdits)} onChange={(v) => setPlan(p, { freeEdits: num(v) })} />
                <Field label="Pages" value={String(c.pages)} onChange={(v) => setPlan(p, { pages: num(v) })} />
                <Field label="Blocks per page" value={String(c.blocksPerPage)} onChange={(v) => setPlan(p, { blocksPerPage: num(v) })} />
                <Field label="Menu items per page" value={String(c.menuItemsPerPage)} onChange={(v) => setPlan(p, { menuItemsPerPage: num(v) })} />
              </div>
              <Field label="Short description" value={c.note} maxLength={200} onChange={(v) => setPlan(p, { note: v })} />
              <label className="flex flex-col gap-1 text-sm">
                Features (one per line)
                <textarea className={`${inputCls} py-2`} rows={4} value={c.features.join("\n")} onChange={(e) => setPlan(p, { features: e.target.value.split("\n").slice(0, 8) })} />
              </label>
              <div className="flex flex-wrap gap-4 text-sm">
                <label className="flex min-h-11 items-center gap-2">
                  <input type="checkbox" checked={c.featured} onChange={(e) => setPlan(p, { featured: e.target.checked })} /> Highlight as popular
                </label>
                <label className="flex min-h-11 items-center gap-2">
                  <input type="checkbox" checked={c.from} onChange={(e) => setPlan(p, { from: e.target.checked })} /> Show “from” before the price
                </label>
              </div>
            </div>
          );
        })}
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Edit fee" value={String(pr.editFee)} onChange={(v) => setPr((s) => ({ ...s, editFee: num(v) }))} />
          <Field label="Custom domain fee" value={String(pr.domainFee)} onChange={(v) => setPr((s) => ({ ...s, domainFee: num(v) }))} />
          <Field label="Migration fee" value={String(pr.migrationFee)} onChange={(v) => setPr((s) => ({ ...s, migrationFee: num(v) }))} />
          <Field label="Free months on annual" value={String(pr.annualFreeMonths)} onChange={(v) => setPr((s) => ({ ...s, annualFreeMonths: num(v) }))} />
        </div>
        <div>
          <Button loading={busy === "pr"} disabled={busy !== null} onClick={() => run("pr", () => savePricing(pr))}>
            Save pricing
          </Button>
        </div>
      </section>

      <section className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-5">
        <h2 className="ws-h2">Payment methods</h2>
        <p className="text-sm text-muted">Customers see the enabled ones with the account and instructions you write here.</p>
        {methods.map((m, i) => {
          const set = (patch: Partial<PaymentMethod>) => setMethods((l) => l.map((x, j) => (j === i ? { ...x, ...patch } : x)));
          return (
            <div key={i} className="flex flex-col gap-3 rounded-xl border border-line p-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Name" value={m.label} maxLength={40} onChange={(v) => set({ label: v })} />
                <label className="flex flex-col gap-1 text-sm">
                  Type
                  <select className={inputCls} value={m.kind} onChange={(e) => set({ kind: e.target.value as PaymentMethod["kind"] })}>
                    {METHOD_KINDS.map((k) => (
                      <option key={k}>{k}</option>
                    ))}
                  </select>
                </label>
              </div>
              <Field label="Account / number / IBAN" value={m.account} maxLength={120} onChange={(v) => set({ account: v })} />
              <Field label="Instructions" value={m.instructions} maxLength={400} onChange={(v) => set({ instructions: v })} />
              <div className="flex items-center justify-between">
                <label className="flex min-h-11 items-center gap-2 text-sm">
                  <input type="checkbox" checked={m.enabled} onChange={(e) => set({ enabled: e.target.checked })} /> Enabled
                </label>
                <Button variant="outline" onClick={() => setMethods((l) => l.filter((_, j) => j !== i))}>
                  Remove
                </Button>
              </div>
            </div>
          );
        })}
        <div className="flex gap-2">
          <Button variant="secondary" disabled={methods.length >= 8} onClick={() => setMethods((l) => [...l, { id: "", kind: "wallet", label: "", account: "", instructions: "", enabled: true }])}>
            Add method
          </Button>
          <Button loading={busy === "m"} disabled={busy !== null} onClick={() => run("m", () => saveMethods(methods))}>
            Save methods
          </Button>
        </div>
      </section>

      <section className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-5">
        <h2 className="ws-h2">Integrations and MCP</h2>
        <p className="text-sm text-muted">Addresses and notes only (https). Keep secret keys in Cloudflare secrets, never here.</p>
        {ints.map((it, i) => {
          const set = (patch: Partial<Integration>) => setInts((l) => l.map((x, j) => (j === i ? { ...x, ...patch } : x)));
          return (
            <div key={i} className="flex flex-col gap-3 rounded-xl border border-line p-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Name" value={it.name} maxLength={60} onChange={(v) => set({ name: v })} />
                <label className="flex flex-col gap-1 text-sm">
                  Type
                  <select className={inputCls} value={it.type} onChange={(e) => set({ type: e.target.value as Integration["type"] })}>
                    {INTEGRATION_TYPES.map((k) => (
                      <option key={k}>{k}</option>
                    ))}
                  </select>
                </label>
              </div>
              <Field label="URL (https)" value={it.url} maxLength={300} onChange={(v) => set({ url: v })} />
              <Field label="Note" value={it.note} maxLength={300} onChange={(v) => set({ note: v })} />
              <div className="flex items-center justify-between">
                <label className="flex min-h-11 items-center gap-2 text-sm">
                  <input type="checkbox" checked={it.enabled} onChange={(e) => set({ enabled: e.target.checked })} /> Enabled
                </label>
                <Button variant="outline" onClick={() => setInts((l) => l.filter((_, j) => j !== i))}>
                  Remove
                </Button>
              </div>
            </div>
          );
        })}
        <div className="flex gap-2">
          <Button variant="secondary" disabled={ints.length >= 20} onClick={() => setInts((l) => [...l, { id: "", type: "mcp", name: "", url: "", enabled: true, note: "" }])}>
            Add integration
          </Button>
          <Button loading={busy === "i"} disabled={busy !== null} onClick={() => run("i", () => saveIntegrations(ints))}>
            Save integrations
          </Button>
        </div>
      </section>
    </div>
  );
}
