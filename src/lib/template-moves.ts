/**
 * Free element moves: any text or image of a template can be nudged from where the template put it.
 * Keys are "t<slot>" for texts and "i<slot>" for images; values are pixel offsets (+x right, +y down).
 * The offset is a CSS transform, so nothing else on the page reflows and a bad value can't break the layout.
 */
export type MoveMap = Record<string, { x: number; y: number }>;

export const MAX_MOVES = 80;
export const MAX_OFFSET = 600;

const clamp = (n: unknown) => (typeof n === "number" && Number.isFinite(n) ? Math.max(-MAX_OFFSET, Math.min(MAX_OFFSET, Math.round(n))) : 0);

export function normalizeMoves(v: unknown): MoveMap | undefined {
  if (!v || typeof v !== "object" || Array.isArray(v)) return undefined;
  const out: MoveMap = {};
  for (const [k, raw] of Object.entries(v as Record<string, unknown>)) {
    if (Object.keys(out).length >= MAX_MOVES) break;
    if (!/^[ti]\d{1,4}$/.test(k) || !raw || typeof raw !== "object") continue;
    const r = raw as Record<string, unknown>;
    const x = clamp(r.x);
    const y = clamp(r.y);
    if (x || y) out[k] = { x, y };
  }
  return Object.keys(out).length ? out : undefined;
}

/** A key is valid for a template when its slot exists. */
export const moveKeyOk = (k: string, textCount: number, imageCount: number) => {
  const m = /^([ti])(\d{1,4})$/.exec(k);
  return !!m && Number(m[2]) < (m[1] === "t" ? textCount : imageCount);
};

/** The stylesheet that applies the moves (published pages and the editor preview use the same one). */
export function movesStyle(m: MoveMap | undefined): string {
  if (!m) return "";
  const rules = Object.entries(m).map(([k, o]) => `[data-ws-m="${k}"]{display:inline-block;transform:translate(${o.x}px,${o.y}px)}`);
  return rules.length ? `<style id="ws-moves">${rules.join("")}</style>` : "";
}
