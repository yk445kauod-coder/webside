"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { lockVault, saveSecrets, unlockVault, vaultExists, wipeVault } from "@/lib/vault";

type S = Record<string, string>;
const inp = "h-11 rounded-xl border border-line px-3";
const GH = "https://api.github.com";

interface GhJson {
  sha: string;
  default_branch: string;
  object: { sha: string };
  tree: { sha: string };
}

async function gh(token: string, path: string, init?: RequestInit) {
  const r = await fetch(GH + path, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json", "Content-Type": "application/json", ...(init?.headers ?? {}) },
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`GitHub ${r.status}: ${(j as { message?: string }).message ?? ""}`);
  return j as unknown as GhJson;
}

/** One commit with every exported file, made straight from the browser with the owner's own token. */
async function pushToGithub(slug: string, s: S, say: (t: string) => void) {
  const [owner, repo] = (s.ghRepo ?? "").split("/");
  if (!owner || !repo) throw new Error("اكتب الريبو بالشكل owner/repo");
  const token = s.ghToken;
  if (!token) throw new Error("حط توكن GitHub.");
  say("بجهّز الملفات…");
  const exp = await fetch(`/api/sites/${slug}/export?format=json`);
  if (!exp.ok) throw new Error(await exp.text());
  const { files } = (await exp.json()) as { files: { path: string; content: string; encoding?: "base64" }[] };
  const meta = await gh(token, `/repos/${owner}/${repo}`);
  const branch = s.ghBranch || (meta.default_branch as string) || "main";
  let base: string;
  try {
    base = (await gh(token, `/repos/${owner}/${repo}/git/ref/heads/${branch}`)).object.sha;
  } catch {
    const d = await gh(token, `/repos/${owner}/${repo}/git/ref/heads/${meta.default_branch}`);
    await gh(token, `/repos/${owner}/${repo}/git/refs`, { method: "POST", body: JSON.stringify({ ref: `refs/heads/${branch}`, sha: d.object.sha }) });
    base = d.object.sha;
  }
  const baseCommit = await gh(token, `/repos/${owner}/${repo}/git/commits/${base}`);
  say(`برفع ${files.length} ملف…`);
  const tree = [];
  for (const f of files) {
    const b = await gh(token, `/repos/${owner}/${repo}/git/blobs`, { method: "POST", body: JSON.stringify({ content: f.content, encoding: f.encoding ?? "utf-8" }) });
    tree.push({ path: f.path, mode: "100644", type: "blob", sha: b.sha });
  }
  const t = await gh(token, `/repos/${owner}/${repo}/git/trees`, { method: "POST", body: JSON.stringify({ base_tree: baseCommit.tree.sha, tree }) });
  const c = await gh(token, `/repos/${owner}/${repo}/git/commits`, {
    method: "POST",
    body: JSON.stringify({ message: `WebSide: update ${slug}`, tree: t.sha, parents: [base] }),
  });
  await gh(token, `/repos/${owner}/${repo}/git/refs/heads/${branch}`, { method: "PATCH", body: JSON.stringify({ sha: c.sha }) });
  return `اترفع على ${owner}/${repo} (${branch}).`;
}

/** OpenAI-compatible chat call (Neon AI Gateway and similar), token never leaves this browser except to the gateway. */
async function askGateway(s: S, prompt: string) {
  if (!s.aiUrl || !s.aiToken) throw new Error("حط رابط الـ Gateway والتوكن.");
  const base = s.aiUrl.replace(/\/+$/, "");
  const url = /\/chat\/completions$/.test(base) ? base : base + "/chat/completions";
  if (!/^https:\/\//.test(url)) throw new Error("الرابط لازم يبدأ بـ https://");
  const r = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${s.aiToken}` },
    body: JSON.stringify({ model: s.aiModel || undefined, messages: [{ role: "user", content: prompt }], max_tokens: 400 }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`Gateway ${r.status}: ${JSON.stringify(j).slice(0, 200)}`);
  return String(j?.choices?.[0]?.message?.content ?? JSON.stringify(j).slice(0, 400));
}

export function VaultPanel({ slug }: { slug: string }) {
  const [pass, setPass] = useState("");
  const [secrets, setSecrets] = useState<S | null>(null);
  const [exists, setExists] = useState(() => (typeof window === "undefined" ? false : vaultExists()));
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [prompt, setPrompt] = useState("اكتب وصف قصير لمطعم في الإسكندرية.");
  const [out, setOut] = useState("");
  const say = (text: string, ok = true) => setMsg({ ok, text });
  const fail = (e: unknown) => say(e instanceof Error ? e.message : "حصل خطأ.", false);

  async function open() {
    setBusy("open");
    try {
      setSecrets(await unlockVault(pass));
      setExists(true);
      setPass("");
      say("الخزنة مفتوحة.");
    } catch (e) {
      const m = e instanceof Error ? e.message : "";
      say(m === "bad-passphrase" ? "كلمة السر غلط." : m === "short-passphrase" ? "كلمة السر 8 حروف على الأقل." : "المتصفح ده مش بيدعم التشفير.", false);
    }
    setBusy(null);
  }
  async function save() {
    if (!secrets) return;
    setBusy("save");
    try {
      await saveSecrets(secrets);
      say("اتحفظ مشفّر في المتصفح ده بس.");
    } catch (e) {
      fail(e);
    }
    setBusy(null);
  }
  const set = (k: string, v: string) => setSecrets({ ...(secrets ?? {}), [k]: v });

  return (
    <section className="rounded-2xl border border-line bg-white p-4">
      <h2 className="font-semibold">الخزنة الخاصة (مفاتيح سرية)</h2>
      <p className="mt-1 text-sm text-muted">
        توكن GitHub وتوكن Neon AI Gateway بيتحفظوا في المتصفح بتاعك بس، مشفّرين AES-256 بكلمة سر من عندك. مش بيتبعتوا لسيرفر WebSide ومش بيظهروا في الموقع المنشور. لو نسيت كلمة السر مفيش استرجاع.
      </p>
      {!secrets ? (
        <div className="mt-3 flex flex-wrap gap-2">
          <input type="password" dir="ltr" autoComplete="off" value={pass} onChange={(e) => setPass(e.target.value)} onKeyDown={(e) => e.key === "Enter" && open()} placeholder={exists ? "كلمة سر الخزنة" : "اختار كلمة سر جديدة (8+)"} className={inp + " flex-1"} />
          <Button loading={busy === "open"} disabled={busy !== null || !pass} onClick={open}>{exists ? "فتح الخزنة" : "إنشاء الخزنة"}</Button>
          {exists ? <Button variant="outline" onClick={() => confirm("هتتمسح كل المفاتيح المحفوظة. متأكد؟") && (wipeVault(), setExists(false))}>مسح الخزنة</Button> : null}
        </div>
      ) : (
        <div className="mt-3 grid gap-4">
          <div className="grid gap-3">
            <h3 className="text-sm font-semibold">GitHub</h3>
            <input type="password" dir="ltr" autoComplete="off" value={secrets.ghToken ?? ""} onChange={(e) => set("ghToken", e.target.value)} placeholder="github_pat_… (صلاحية Contents: write)" className={inp} />
            <input dir="ltr" value={secrets.ghRepo ?? ""} onChange={(e) => set("ghRepo", e.target.value)} placeholder="owner/repo" className={inp} />
            <input dir="ltr" value={secrets.ghBranch ?? ""} onChange={(e) => set("ghBranch", e.target.value)} placeholder="branch (اختياري)" className={inp} />
            <div className="flex gap-2">
              <Button size="sm" variant="outline" loading={busy === "gh"} disabled={busy !== null} onClick={async () => { setBusy("gh"); try { await saveSecrets(secrets); say(await pushToGithub(slug, secrets, (t) => say(t))); } catch (e) { fail(e); } setBusy(null); }}>
                ارفع الموقع على GitHub
              </Button>
            </div>
          </div>
          <div className="grid gap-3">
            <h3 className="text-sm font-semibold">Neon AI Gateway</h3>
            <input dir="ltr" value={secrets.aiUrl ?? ""} onChange={(e) => set("aiUrl", e.target.value)} placeholder="https://…/v1 (متوافق مع OpenAI)" className={inp} />
            <input type="password" dir="ltr" autoComplete="off" value={secrets.aiToken ?? ""} onChange={(e) => set("aiToken", e.target.value)} placeholder="التوكن" className={inp} />
            <input dir="ltr" value={secrets.aiModel ?? ""} onChange={(e) => set("aiModel", e.target.value)} placeholder="model (اختياري)" className={inp} />
            <textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} rows={2} className="rounded-xl border border-line p-3 text-sm" />
            <div className="flex gap-2">
              <Button size="sm" variant="outline" loading={busy === "ai"} disabled={busy !== null} onClick={async () => { setBusy("ai"); try { await saveSecrets(secrets); setOut(await askGateway(secrets, prompt)); say("الـ Gateway شغال."); } catch (e) { fail(e); } setBusy(null); }}>
                جرّب الـ Gateway
              </Button>
            </div>
            {out ? <pre className="whitespace-pre-wrap rounded-xl bg-ink-soft p-3 text-sm">{out}</pre> : null}
          </div>
          <div className="flex gap-2">
            <Button size="sm" loading={busy === "save"} disabled={busy !== null} onClick={save}>حفظ مشفّر</Button>
            <Button size="sm" variant="outline" onClick={() => { lockVault(); setSecrets(null); setMsg(null); }}>قفل الخزنة</Button>
          </div>
        </div>
      )}
      {msg ? <p role={msg.ok ? "status" : "alert"} className={"mt-2 text-sm " + (msg.ok ? "text-success" : "text-danger")}>{msg.text}</p> : null}
    </section>
  );
}
