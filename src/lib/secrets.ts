// Server-side secrets for Dynamic-plan sites (like environment secrets).
// AES-256-GCM, key = SHA-256(WS_SECRET_KEY env var), AAD = "<siteId>:<name>" so a value can't be moved between sites.
// Without WS_SECRET_KEY nothing is stored. Secrets are write-only from the UI and only the proxy routes decrypt them.

type Db = { all(sql: string, params?: unknown[]): Promise<Record<string, unknown>[]>; run(sql: string, params?: unknown[]): Promise<unknown> };

const b64 = (u: Uint8Array) => btoa(String.fromCharCode(...u));
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

export const secretsConfigured = () => (process.env.WS_SECRET_KEY ?? "").length >= 16;

async function key(): Promise<CryptoKey> {
  const raw = process.env.WS_SECRET_KEY ?? "";
  if (raw.length < 16) throw new Error("no-secret-key");
  const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(raw));
  return crypto.subtle.importKey("raw", h, "AES-GCM", false, ["encrypt", "decrypt"]);
}

export async function encryptSecret(siteId: string, name: string, value: string): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: new TextEncoder().encode(`${siteId}:${name}`) }, await key(), new TextEncoder().encode(value)));
  return `${b64(iv)}.${b64(ct)}`;
}

export async function decryptSecret(siteId: string, name: string, enc: string): Promise<string | null> {
  try {
    const [iv, ct] = enc.split(".");
    const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(iv) as BufferSource, additionalData: new TextEncoder().encode(`${siteId}:${name}`) }, await key(), unb64(ct) as BufferSource);
    return new TextDecoder().decode(pt);
  } catch {
    return null;
  }
}

export async function putSecret(db: Db, siteId: string, name: string, value: string) {
  await db.run(
    "INSERT INTO site_secrets (site_id, name, value_enc, updated_at) VALUES (?,?,?,?) ON CONFLICT(site_id, name) DO UPDATE SET value_enc=excluded.value_enc, updated_at=excluded.updated_at",
    [siteId, name, await encryptSecret(siteId, name, value), new Date().toISOString()],
  );
}

export async function getSecret(db: Db, siteId: string, name: string): Promise<string | null> {
  const r = (await db.all("SELECT value_enc FROM site_secrets WHERE site_id = ? AND name = ?", [siteId, name]))[0];
  return r ? decryptSecret(siteId, name, String(r.value_enc)) : null;
}
