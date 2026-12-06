/**
 * Browser-only encrypted vault for the owner's private keys (GitHub token, Neon AI Gateway token...).
 * Nothing here ever reaches the WebSide server or a published page:
 *  - key = PBKDF2-SHA256(passphrase, random salt, 600k iterations)
 *  - data = AES-256-GCM with a fresh random IV on every save
 *  - only the ciphertext is stored in localStorage; the derived key lives in memory until lock()/tab close.
 */
const STORE = "ws_vault_v1";
const ITER = 600_000;

type Secrets = Record<string, string>;
let session: { key: CryptoKey; salt: Uint8Array } | null = null;

const b64 = (u: Uint8Array) => btoa(String.fromCharCode(...u));
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const enc = new TextEncoder();

async function derive(pass: string, salt: Uint8Array): Promise<CryptoKey> {
  const base = await crypto.subtle.importKey("raw", enc.encode(pass), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: salt as BufferSource, iterations: ITER, hash: "SHA-256" },
    base,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

function read(): { salt: string; iv: string; ct: string } | null {
  try {
    const raw = localStorage.getItem(STORE);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export const vaultExists = () => read() !== null;
export const vaultUnlocked = () => session !== null;
export const lockVault = () => {
  session = null;
};
export const wipeVault = () => {
  session = null;
  try {
    localStorage.removeItem(STORE);
  } catch {}
};

async function persist(secrets: Secrets): Promise<void> {
  if (!session) throw new Error("locked");
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, session.key, enc.encode(JSON.stringify(secrets))));
  localStorage.setItem(STORE, JSON.stringify({ salt: b64(session.salt), iv: b64(iv), ct: b64(ct) }));
}

/** Create a new vault (or unlock the existing one). Returns the decrypted secrets. Throws "bad-passphrase". */
export async function unlockVault(pass: string): Promise<Secrets> {
  const stored = read();
  if (!stored) {
    if (pass.length < 8) throw new Error("short-passphrase");
    const salt = crypto.getRandomValues(new Uint8Array(16));
    session = { key: await derive(pass, salt), salt };
    await persist({});
    return {};
  }
  const salt = unb64(stored.salt);
  const key = await derive(pass, salt);
  try {
    const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(stored.iv) as BufferSource }, key, unb64(stored.ct) as BufferSource);
    session = { key, salt };
    return JSON.parse(new TextDecoder().decode(pt)) as Secrets;
  } catch {
    throw new Error("bad-passphrase");
  }
}

export async function saveSecrets(secrets: Secrets): Promise<void> {
  await persist(secrets);
}
