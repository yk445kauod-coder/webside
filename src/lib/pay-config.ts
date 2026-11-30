// How customers can pay. The owner edits this list from SUDO; nothing is hard-coded in the pages.
export type MethodKind = "instapay" | "wallet" | "bank" | "cash" | "other";
export const METHOD_KINDS: MethodKind[] = ["instapay", "wallet", "bank", "cash", "other"];

export interface PaymentMethod {
  id: string;
  kind: MethodKind;
  label: string;
  /** Number, handle or IBAN shown to the customer. */
  account: string;
  instructions: string;
  enabled: boolean;
}

export const DEFAULT_METHODS: PaymentMethod[] = [{ id: "instapay", kind: "instapay", label: "InstaPay", account: "", instructions: "", enabled: true }];

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 30);

export function normalizeMethods(v: unknown): PaymentMethod[] {
  if (!Array.isArray(v)) return DEFAULT_METHODS;
  const out: PaymentMethod[] = [];
  const seen = new Set<string>();
  for (const raw of v) {
    if (out.length >= 8 || !raw || typeof raw !== "object") continue;
    const o = raw as Record<string, unknown>;
    const label = typeof o.label === "string" ? o.label.trim().slice(0, 40) : "";
    if (!label) continue;
    let id = slug(typeof o.id === "string" && o.id ? o.id : label) || `m${out.length + 1}`;
    while (seen.has(id)) id += "-2";
    seen.add(id);
    out.push({
      id,
      kind: METHOD_KINDS.includes(o.kind as MethodKind) ? (o.kind as MethodKind) : "other",
      label,
      account: typeof o.account === "string" ? o.account.trim().slice(0, 120) : "",
      instructions: typeof o.instructions === "string" ? o.instructions.trim().slice(0, 400) : "",
      enabled: o.enabled !== false,
    });
  }
  return out;
}
