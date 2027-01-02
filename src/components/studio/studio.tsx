"use client";

import { useEffect, useRef, useState } from "react";
import { SwarmCursors, WebbyStatus, type AgentPhase } from "@/components/agent/webby-agent";
import { CAFE } from "@/lib/studio-cafe";
import { publishStudio } from "@/app/dashboard/studio/actions";
import { STARTER, STUDIO_FILES, applyReply, bundle, studioPrompt, type Files, type StudioFile } from "@/lib/studio";

const KEY = "webby-studio-v1";
const ERRORS: Record<number, string> = { 401: "سجّل دخول الأول.", 402: "رصيد الذكاء الاصطناعي الشهري خلص.", 413: "المشروع كبر على الوكيل حالياً.", 429: "استنى لحظة وجرّب تاني." };

export function Studio() {
  const [files, setFiles] = useState<Files>(STARTER);
  const [history, setHistory] = useState<Files[]>([]);
  const [tab, setTab] = useState<"preview" | StudioFile>("preview");
  const [input, setInput] = useState("");
  const [log, setLog] = useState<{ me: boolean; text: string }[]>([]);
  const [phase, setPhase] = useState<AgentPhase>("idle");
  const [pick, setPick] = useState(false);
  const [selected, setSelected] = useState("");
  const [loaded, setLoaded] = useState(false);
  const frame = useRef<HTMLIFrameElement>(null);
  const [slug, setSlug] = useState("");
  const [published, setPublished] = useState<{ url?: string; error?: string }>({});
  const [publishing, setPublishing] = useState(false);
  async function publish() {
    setPublishing(true);
    try {
      setPublished(await publishStudio(slug, files));
    } catch {
      setPublished({ error: "النشر فشل، جرّب تاني." });
    } finally {
      setPublishing(false);
    }
  }

  // Drafts stay in this browser for now.
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) ?? "null") as Partial<Files> | null;
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (saved) setFiles({ ...STARTER, ...saved });
    } catch {}
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(files));
    } catch {}
  }, [files, loaded]);
  useEffect(() => {
    const onPick = (e: MessageEvent) => {
      if (e.source !== frame.current?.contentWindow || typeof e.data?.studioPick !== "string") return;
      setSelected(e.data.studioPick.slice(0, 1500));
      setPick(false);
    };
    window.addEventListener("message", onPick);
    return () => window.removeEventListener("message", onPick);
  }, []);

  const busy = phase !== "idle";

  async function send() {
    const request = input.trim();
    if (!request || busy) return;
    setInput("");
    setLog((l) => [...l, { me: true, text: request }]);
    setPhase("thinking");
    const say = (text: string) => setLog((l) => [...l, { me: false, text }]);
    try {
      const res = await fetch("/api/agent", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ mode: "studio", messages: [{ role: "user", content: studioPrompt(files, request, selected || undefined) }] }),
        signal: AbortSignal.timeout(60_000),
      });
      if (!res.ok) return say(ERRORS[res.status] ?? "Webby مش متاح دلوقتي، جرّب تاني.");
      setPhase("writing");
      const { reply } = (await res.json()) as { reply?: string };
      const result = applyReply(files, reply ?? "");
      if (!result.changed.length) return say(result.errors.length ? "التعديل ما اتطبقش، اطلبه بشكل أوضح." : result.message || "ما غيّرتش حاجة.");
      setPhase("executing");
      setHistory((h) => [...h.slice(-19), files]);
      setFiles(result.files);
      setSelected("");
      setTab("preview");
      await new Promise((r) => setTimeout(r, 1200));
      say(`${result.message || "تم."} (${result.changed.join("، ")})${result.errors.length ? " — فيه تعديل ما اتطبقش." : ""}`);
    } catch {
      say("Webby مش متاح دلوقتي، جرّب تاني.");
    } finally {
      setPhase("idle");
    }
  }

  function download() {
    const url = URL.createObjectURL(new Blob([bundle(files)], { type: "text/html" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "index.html";
    a.click();
    URL.revokeObjectURL(url);
  }

  const btn = "min-h-11 rounded-xl border border-line px-3 text-sm font-medium disabled:opacity-50";
  return (
    <div className="flex flex-col gap-4 lg:flex-row-reverse">
      <section className="min-w-0 flex-1">
        <div className="mb-2 flex flex-wrap gap-2" dir="ltr">
          {(["preview", ...STUDIO_FILES] as const).map((t) => (
            <button key={t} type="button" aria-pressed={tab === t} onClick={() => setTab(t)} className={`${btn} ${tab === t ? "bg-surface font-semibold" : ""}`}>{t}</button>
          ))}
        </div>
        <div className="relative h-[60vh] overflow-hidden rounded-2xl border border-line bg-white">
          {tab === "preview" ? (
            <iframe ref={frame} title="preview" sandbox="allow-scripts allow-popups allow-modals" srcDoc={bundle(files, pick)} className="h-full w-full" />
          ) : (
            <textarea aria-label={tab} dir="ltr" spellCheck={false} readOnly={busy} value={files[tab]} onChange={(e) => setFiles({ ...files, [tab]: e.target.value })} className="h-full w-full resize-none p-3 font-mono text-[13px] text-black" />
          )}
          <SwarmCursors active={phase === "writing" || phase === "executing"} />
        </div>
        <div className="mt-2 flex flex-wrap gap-2">
          <button type="button" className={btn} aria-pressed={pick} onClick={() => { setPick(!pick); setTab("preview"); }}>{pick ? "اضغط على عنصر…" : "حدّد عنصر"}</button>
          <button type="button" className={btn} disabled={busy || !history.length} onClick={() => { setFiles(history[history.length - 1]); setHistory(history.slice(0, -1)); }}>تراجع</button>
          <button type="button" className={btn} onClick={download}>نزّل الموقع</button>
          <button type="button" className={btn} disabled={busy} onClick={() => { setHistory((h) => [...h, files]); setFiles(STARTER); }}>مشروع جديد</button>
          <button type="button" className={btn} disabled={busy} onClick={() => { setHistory((h) => [...h, files]); setFiles(CAFE); setTab("preview"); }}>قالب الكافيه</button>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <input value={slug} onChange={(e) => setSlug(e.target.value)} dir="ltr" placeholder="my-cafe" aria-label="عنوان الموقع" className="min-h-11 rounded-xl border border-line px-3 text-base" />
          <button type="button" className={btn} disabled={publishing || busy} onClick={publish}>{publishing ? "بينشر…" : "انشر"}</button>
          <a href="/dashboard/studio/manage" className="text-sm font-semibold underline">المنيو والطلبات</a>
          {published.url ? <a href={published.url} target="_blank" rel="noreferrer" className="text-sm underline">اتنشر، افتح الموقع</a> : null}
          {published.error ? <p role="alert" className="text-sm text-danger">{published.error}</p> : null}
        </div>
      </section>

      <section className="flex w-full flex-col gap-3 lg:w-80">
        <h1 className="ws-h2">Webby Studio</h1>
        <div className="flex max-h-[45vh] flex-col gap-2 overflow-y-auto" aria-live="polite">
          {log.map((m, i) => (
            <p key={i} className={`whitespace-pre-wrap rounded-xl border border-line p-3 text-sm ${m.me ? "bg-surface" : ""}`}>{m.text}</p>
          ))}
        </div>
        <WebbyStatus phase={phase} />
        {selected ? (
          <button type="button" className={btn} onClick={() => setSelected("")}>عنصر محدد ✕</button>
        ) : null}
        <textarea aria-label="طلبك" value={input} onChange={(e) => setInput(e.target.value)} placeholder="مثلاً: صفحة هبوط لكافيه بمنيو وزرار واتساب" rows={3} className="rounded-xl border border-line p-3 text-base" />
        <button type="button" onClick={send} disabled={busy || !input.trim()} className={btn}>ابعت لـ Webby</button>
      </section>
    </div>
  );
}
