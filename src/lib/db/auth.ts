import { cookies } from "next/headers";
import { getDb, sha256, SESSION_COOKIE, SESSION_DAYS, currentUser } from "./runtime";
import { isSudoEmail, type DbUser } from "./query";

const ITER = 100_000;
const b64 = (b: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(b instanceof Uint8Array ? b : new Uint8Array(b))));
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

async function derive(password: string, salt: Uint8Array, iter: number) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: salt as BufferSource, iterations: iter }, key, 256));
}

export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return `pbkdf2$${ITER}$${b64(salt)}$${b64(await derive(password, salt, ITER))}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [alg, it, salt, hash] = stored.split("$");
  if (alg !== "pbkdf2" || !it || !salt || !hash) return false;
  const got = await derive(password, unb64(salt), Number(it));
  const want = unb64(hash);
  if (got.length !== want.length) return false;
  let diff = 0;
  for (let i = 0; i < got.length; i++) diff |= got[i] ^ want[i];
  return diff === 0;
}

async function startSession(userId: string) {
  const token = b64(crypto.getRandomValues(new Uint8Array(32))).replace(/[+/=]/g, "x");
  const exp = new Date(Date.now() + SESSION_DAYS * 864e5);
  const db = await getDb();
  await db.run("INSERT INTO sessions (id, user_id, expires_at) VALUES (?,?,?)", [await sha256(token), userId, exp.toISOString()]);
  // Opportunistic cleanup keeps the table small without a cron.
  await db.run("DELETE FROM sessions WHERE expires_at < ?", [new Date().toISOString()]);
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: exp,
    domain: process.env.NEXT_PUBLIC_COOKIE_HOST || undefined,
  });
}

type AuthErr = { message: string; code?: string };
type AuthRes = { data: { user: DbUser | null; session: { ok: true } | null }; error: AuthErr | null };
const bad = (message: string, code?: string): AuthRes => ({ data: { user: null, session: null }, error: { message, code } });

/** Failed sign-ins allowed per email in 15 minutes before a pause. */
export const MAX_FAILED_LOGINS = 8;

export const auth = {
  async getUser(): Promise<{ data: { user: DbUser | null } }> {
    return { data: { user: await currentUser() } };
  },

  async signUp(a: { email: string; password: string; options?: { data?: { display_name?: string } } }): Promise<AuthRes> {
    const email = a.email.trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return bad("Enter a valid email address.");
    if (a.password.length < 8) return bad("Password must be at least 8 characters.");
    const db = await getDb();
    // Admin rights are granted by email and signup does not verify ownership, so an allowlisted address cannot be claimed here.
    const envSudo = (process.env.SUDO_ADMIN_EMAILS ?? "").split(",").map((s) => s.trim()).filter(Boolean);
    if (await isSudoEmail(db, email, envSudo)) return bad("This email can't be used to sign up.");
    if ((await db.all("SELECT 1 AS x FROM users WHERE email = ?", [email])).length) return bad("That email is already registered. Try signing in.", "user_already_exists");
    const id = crypto.randomUUID();
    await db.run("INSERT INTO users (id, email, password_hash) VALUES (?,?,?)", [id, email, await hashPassword(a.password)]);
    const name = (a.options?.data?.display_name ?? "").trim() || email.split("@")[0];
    await db.run("INSERT INTO profiles (id, email, display_name) VALUES (?,?,?)", [id, email, name]);
    await startSession(id);
    return { data: { user: { id, email }, session: { ok: true } }, error: null };
  },

  async signInWithPassword(a: { email: string; password: string }): Promise<AuthRes> {
    const db = await getDb();
    const email = a.email.trim().toLowerCase();
    // Brute-force guard: too many recent failures for this email pause sign-in for a while.
    const recent = await db.all("SELECT COUNT(*) AS n FROM login_attempts WHERE email = ? AND at > strftime('%Y-%m-%dT%H:%M:%fZ','now','-15 minutes')", [email]);
    if (Number(recent[0]?.n ?? 0) >= MAX_FAILED_LOGINS) return bad("Too many failed attempts. Try again in 15 minutes.", "rate_limited");
    const rows = await db.all("SELECT id, email, password_hash FROM users WHERE email = ?", [email]);
    const u = rows[0];
    // Same work either way so timing doesn't reveal whether the email exists.
    const ok = await verifyPassword(a.password, u ? String(u.password_hash) : "pbkdf2$100000$AAAAAAAAAAAAAAAAAAAAAA==$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=");
    if (!u || !ok) {
      await db.run("INSERT INTO login_attempts (email) VALUES (?)", [email]);
      await db.run("DELETE FROM login_attempts WHERE at < strftime('%Y-%m-%dT%H:%M:%fZ','now','-1 day')");
      return bad("Invalid login credentials", "invalid_credentials");
    }
    await db.run("DELETE FROM login_attempts WHERE email = ?", [email]);
    await startSession(String(u.id));
    return { data: { user: { id: String(u.id), email: String(u.email) }, session: { ok: true } }, error: null };
  },

  async signOut(): Promise<{ error: null }> {
    const jar = await cookies();
    const token = jar.get(SESSION_COOKIE)?.value;
    if (token) await (await getDb()).run("DELETE FROM sessions WHERE id = ?", [await sha256(token)]);
    const domain = process.env.NEXT_PUBLIC_COOKIE_HOST || undefined;
    jar.set(SESSION_COOKIE, "", { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 0, expires: new Date(0), domain });
    if (domain) jar.set(SESSION_COOKIE, "", { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 0, expires: new Date(0) });
    return { error: null };
  },
};
