// Contact/booking forms on published sites post here. The platform stores each message per site (D1) so
// nothing depends on a third-party form service, and the owner reads and exports them from the dashboard.

export const FORM_PLACEHOLDER = "https://formspree.io/f/your-form-id";
export const MAX_FIELDS = 30;
export const MAX_FIELD_CHARS = 2000;
export const MAX_PER_HOUR = 30;

/** Plain {name: value} from a posted form: trimmed, capped, internal "_" fields and empty values dropped. */
export function cleanFields(input: Iterable<[string, unknown]>): Record<string, string> {
  const out: Record<string, string> = {};
  let n = 0;
  for (const [k, v] of input) {
    if (n >= MAX_FIELDS) break;
    if (typeof v !== "string") continue;
    const key = k.trim().slice(0, 60);
    const val = v.trim().slice(0, MAX_FIELD_CHARS);
    if (!key || key.startsWith("_") || !val) continue;
    out[key] = val;
    n++;
  }
  return out;
}

/** Quote one CSV cell; also neutralises spreadsheet formulas ("=", "+", "-", "@"). */
export function csvCell(v: string): string {
  const s = /^[=+\-@\t\r]/.test(v) ? "'" + v : v;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCsv(rows: { created_at: string; data: Record<string, string> }[]): string {
  const cols: string[] = [];
  for (const r of rows) for (const k of Object.keys(r.data)) if (!cols.includes(k)) cols.push(k);
  const lines = [["date", ...cols].map(csvCell).join(",")];
  for (const r of rows) lines.push([r.created_at, ...cols.map((c) => r.data[c] ?? "")].map(csvCell).join(","));
  return "﻿" + lines.join("\r\n");
}

/** Points every placeholder form action at this platform's endpoint for the site. */
export function wireForms(html: string, endpoint: string): string {
  return html.split(FORM_PLACEHOLDER).join(endpoint);
}
