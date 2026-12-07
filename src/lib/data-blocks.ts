// "Dynamic" blocks (DataForm / DataList) are plain HTML marked with data-ws-* attributes. The integration script
// bound on the published page posts them to the site's hosted D1 collection. Saving a page keeps the D1
// integration in sync, so a feature the owner (or the AI) adds works without any extra setup.

export interface FieldSpec {
  key: string;
  label: string;
  kind: "text" | "tel" | "email" | "textarea";
}

const KEY = /^[A-Za-z][\w-]{0,29}$/;
export const COLLECTION = /^[a-z][a-z0-9_]{0,30}$/;

/** "name:الاسم, phone:الموبايل, notes" -> field specs. Keys must be latin; the label may be any language. */
export function parseFields(spec: string): FieldSpec[] {
  const out: FieldSpec[] = [];
  for (const part of String(spec ?? "").split(",").slice(0, 12)) {
    const [k, ...rest] = part.split(":");
    const key = (k ?? "").trim();
    if (!KEY.test(key) || out.some((f) => f.key === key)) continue;
    const label = rest.join(":").trim() || key;
    const kind = /phone|mobile|tel/i.test(key) ? "tel" : /mail/i.test(key) ? "email" : /note|message|msg|comment|details|text/i.test(key) ? "textarea" : "text";
    out.push({ key, label: label.slice(0, 60), kind });
  }
  return out;
}

interface Node {
  type?: unknown;
  props?: Record<string, unknown>;
}

function walk(items: unknown, visit: (n: Node) => void, depth = 0) {
  if (!Array.isArray(items) || depth > 8) return;
  for (const it of items as Node[]) {
    if (!it || typeof it !== "object") continue;
    visit(it);
    for (const v of Object.values(it.props ?? {})) walk(v, visit, depth + 1);
  }
}

/** Collections used by the page content: forms need write access, lists need public read. */
export function collectionsFromItems(items: unknown): { all: Set<string>; read: Set<string> } {
  const all = new Set<string>();
  const read = new Set<string>();
  walk(items, (n) => {
    if (n.type !== "DataForm" && n.type !== "DataList") return;
    const c = String(n.props?.collection ?? "").trim();
    if (!COLLECTION.test(c)) return;
    all.add(c);
    if (n.type === "DataList") read.add(c);
  });
  return { all, read };
}

type Db = { all(sql: string, params?: unknown[]): Promise<Record<string, unknown>[]>; run(sql: string, params?: unknown[]): Promise<unknown> };

/** Merge the collections a page uses into the site's D1 integration (Dynamic plan only). Up to 10 collections. */
export async function syncCollections(db: Db, siteId: string, items: unknown): Promise<void> {
  const used = collectionsFromItems(items);
  if (!used.all.size) return;
  const site = (await db.all("SELECT plan FROM sites WHERE id = ?", [siteId]))[0];
  if (!site || site.plan !== "dynamic") return;
  const row = (await db.all("SELECT config FROM site_integrations WHERE site_id = ? AND provider = 'd1'", [siteId]))[0];
  let cfg: Record<string, string> = {};
  try {
    cfg = row ? (JSON.parse(String(row.config)) as Record<string, string>) : {};
  } catch {}
  const have = (cfg.collections ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  const merged = [...new Set([...have, ...used.all])].slice(0, 10);
  const publicRead = cfg.publicRead === "yes" || used.read.size > 0 ? "yes" : "no";
  if (merged.join(",") === have.join(",") && publicRead === (cfg.publicRead ?? "no") && row) return;
  await db.run(
    "INSERT INTO site_integrations (site_id, provider, config, enabled, updated_at) VALUES (?,?,?,1,?) ON CONFLICT(site_id, provider) DO UPDATE SET config=excluded.config, enabled=1, updated_at=excluded.updated_at",
    [siteId, "d1", JSON.stringify({ collections: merged.join(","), publicRead }), new Date().toISOString()],
  );
}
