// Registry of outside services (MCP servers, APIs, webhooks) the owner wants the platform to know about.
// It holds addresses and notes only. Secret keys belong in Cloudflare secrets, never in this list.
import { safeHref } from "@/lib/safe-url";

export type IntegrationType = "mcp" | "api" | "webhook" | "other";
export const INTEGRATION_TYPES: IntegrationType[] = ["mcp", "api", "webhook", "other"];

export interface Integration {
  id: string;
  type: IntegrationType;
  name: string;
  url: string;
  enabled: boolean;
  note: string;
}

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 30);

export function normalizeIntegrations(v: unknown): Integration[] {
  if (!Array.isArray(v)) return [];
  const out: Integration[] = [];
  const seen = new Set<string>();
  for (const raw of v) {
    if (out.length >= 20 || !raw || typeof raw !== "object") continue;
    const o = raw as Record<string, unknown>;
    const name = typeof o.name === "string" ? o.name.trim().slice(0, 60) : "";
    if (!name) continue;
    let id = slug(typeof o.id === "string" && o.id ? o.id : name) || `i${out.length + 1}`;
    while (seen.has(id)) id += "-2";
    seen.add(id);
    const url = typeof o.url === "string" && o.url.trim() ? safeHref(o.url.trim()) : "";
    out.push({
      id,
      type: INTEGRATION_TYPES.includes(o.type as IntegrationType) ? (o.type as IntegrationType) : "other",
      name,
      url: url && /^https:\/\//i.test(url) ? url.slice(0, 300) : "",
      enabled: o.enabled !== false,
      note: typeof o.note === "string" ? o.note.trim().slice(0, 300) : "",
    });
  }
  return out;
}
