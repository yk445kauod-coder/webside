// Uploaded photos are kept in the draft as base64 data URLs and never touch GitHub while the site is
// unpublished. On publish they become real files in the site's own folder (sites/<slug>/assets/…),
// committed in the same atomic commit as the pages, and every reference is rewritten to that path.

import { DATA_IMAGE_RE } from "@/lib/safe-url";
import type { RenderedFile } from "./render";
import type { SiteSnapshot } from "@/lib/types/blocks";

/** Total size of published photos per site; the shared repo and Pages deploy must stay small. */
export const MAX_ASSET_BYTES = 15_000_000;

const EXT: Record<string, string> = { png: "png", jpeg: "jpg", webp: "webp", gif: "gif" };

async function hash(bytes: Uint8Array): Promise<string> {
  const d = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes as BufferSource));
  return Array.from(d.slice(0, 8), (b) => b.toString(16).padStart(2, "0")).join("");
}

function fromBase64(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

/**
 * Replace every uploaded data-URL image in the pages with /<slug>/assets/<hash>.<ext> and return the
 * binary files to commit. Identical images share one file. Pages without uploads come back untouched.
 */
export async function extractImages(
  slug: string,
  pages: SiteSnapshot,
): Promise<{ pages: SiteSnapshot; assets: RenderedFile[] } | { error: string }> {
  const found = new Map<string, string>(); // data URL -> public path
  const assets: RenderedFile[] = [];
  let bytes = 0;
  let failed = "";

  const pending: string[] = [];
  const collect = (v: unknown): void => {
    if (typeof v === "string") {
      if (v.startsWith("data:image/") && !found.has(v) && !pending.includes(v)) pending.push(v);
    } else if (Array.isArray(v)) v.forEach(collect);
    else if (v && typeof v === "object") Object.values(v).forEach(collect);
  };
  collect(pages);
  if (!pending.length) return { pages, assets };

  for (const url of pending) {
    const m = DATA_IMAGE_RE.exec(url);
    if (!m) {
      failed = "One of the uploaded images is not a supported format.";
      break;
    }
    const b64 = url.slice(url.indexOf(",") + 1);
    const data = fromBase64(b64);
    bytes += data.length;
    if (bytes > MAX_ASSET_BYTES) {
      failed = "The uploaded images are too large to publish (over 15 MB in total).";
      break;
    }
    const name = `${await hash(data)}.${EXT[m[1]]}`;
    found.set(url, `/${slug}/assets/${name}`);
    assets.push({ path: `sites/${slug}/assets/${name}`, content: b64, encoding: "base64" });
  }
  if (failed) return { error: failed };

  const swap = (v: unknown): unknown => {
    if (typeof v === "string") return found.get(v) ?? v;
    if (Array.isArray(v)) return v.map(swap);
    if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, swap(x)]));
    return v;
  };
  return { pages: swap(pages) as SiteSnapshot, assets };
}
