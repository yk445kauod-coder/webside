"use server";

import { headers } from "next/headers";
import { getDb, sha256 } from "@/lib/db/runtime";
import { hashPassword } from "@/lib/db/auth";
import { isSudoUser } from "@/lib/auth";

// There is no outbound email yet, so a reset is a two-step handshake: the user asks, and a SUDO admin
// issues a one-hour single-use link and sends it to them (WhatsApp, for example).

export type ResetState = { error?: string; notice?: string };
const NEUTRAL = "لو الإيميل ده مسجّل عندنا، فريقنا هيبعتلك لينك لتغيير كلمة السر.";

export async function requestReset(_p: ResetState, fd: FormData): Promise<ResetState> {
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || email.length > 254) return { error: "اكتب إيميل صحيح." };
  const db = await getDb();
  const u = (await db.all("SELECT id FROM users WHERE email = ?", [email]))[0];
  if (u) {
    const since = new Date(Date.now() - 864e5).toISOString();
    const recent = await db.all("SELECT 1 AS x FROM password_resets WHERE user_id = ? AND created_at > ?", [u.id, since]);
    if (recent.length < 3) {
      await db.run("INSERT INTO password_resets (id, user_id, email) VALUES (?,?,?)", [crypto.randomUUID(), String(u.id), email]);
    }
  }
  return { notice: NEUTRAL };
}

/** SUDO: turn a request into a link. Returns the link once; only its hash is stored. */
export async function issueResetLink(id: string): Promise<{ ok: boolean; link?: string; error?: string }> {
  if (!(await isSudoUser())) return { ok: false, error: "Not allowed." };
  const db = await getDb();
  const r = (await db.all("SELECT id, status FROM password_resets WHERE id = ?", [id]))[0];
  if (!r || r.status === "used") return { ok: false, error: "Request not found or already used." };
  const raw = crypto.getRandomValues(new Uint8Array(24));
  const token = Array.from(raw, (b) => b.toString(16).padStart(2, "0")).join("");
  const exp = new Date(Date.now() + 36e5).toISOString();
  await db.run("UPDATE password_resets SET status='issued', token_hash=?, expires_at=? WHERE id=?", [await sha256(token), exp, id]);
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "";
  const proto = h.get("x-forwarded-proto") ?? "https";
  return { ok: true, link: `${proto}://${host}/reset-password?token=${token}` };
}

export async function resetPassword(_p: ResetState, fd: FormData): Promise<ResetState> {
  const token = String(fd.get("token") ?? "");
  const pw = String(fd.get("password") ?? "");
  if (pw.length < 8) return { error: "كلمة السر لازم تكون 8 حروف على الأقل." };
  if (pw.length > 128) return { error: "كلمة السر طويلة جداً." };
  if (!/^[0-9a-f]{48}$/.test(token)) return { error: "اللينك غير صحيح." };
  const db = await getDb();
  const r = (await db.all("SELECT id, user_id, status, expires_at FROM password_resets WHERE token_hash = ?", [await sha256(token)]))[0];
  if (!r || r.status !== "issued" || !r.expires_at || String(r.expires_at) < new Date().toISOString()) return { error: "اللينك منتهي أو اتستخدم قبل كده. اطلب لينك جديد." };
  await db.run("UPDATE users SET password_hash = ? WHERE id = ?", [await hashPassword(pw), String(r.user_id)]);
  await db.run("UPDATE password_resets SET status='used', token_hash=NULL WHERE id = ?", [String(r.id)]);
  await db.run("DELETE FROM sessions WHERE user_id = ?", [String(r.user_id)]);
  return { notice: "تم تغيير كلمة السر. تقدر تسجّل دخول دلوقتي." };
}
