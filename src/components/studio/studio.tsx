"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ThinkingOrb } from "thinking-orbs";
import { ArrowRight, ArrowUp, Check, Code2, Coffee, Download, Eye, FilePlus2, Monitor, MousePointerClick, Rocket, Smartphone, Undo2, X } from "lucide-react";
import { TextShimmer } from "@/components/agent/text-shimmer";
import { SwarmCursors, type AgentPhase } from "@/components/agent/webby-agent";
import { CAFE } from "@/lib/studio-cafe";
import { BlocksPanel } from "./blocks-panel";
import { applyOps, blocksPrompt, parseReply, render, type Doc, type Library, type Op } from "@/lib/blocks";
import { LAYOUT_COUNT, PRESETS, fromPreset, vocabOf } from "@/lib/presets";
import { publishStudio } from "@/app/dashboard/studio/actions";
import { STARTER, STUDIO_FILES, applyReply, bundle, studioPrompt, type Files, type StudioFile } from "@/lib/studio";

const KEY = "webby-studio-v1";
const DOC_KEY = "webby-studio-doc-v1";
const EMPTY: Doc = { title: "موقعي", accent: "indigo", font: "Cairo", vocab: "company", blocks: [] };
const pageFiles = (doc: Doc, lib: Library): Files => ({ "index.html": render(doc, lib), "styles.css": "", "script.js": "" });
const ERRORS: Record<number, string> = { 401: "سجّل دخول الأول.", 402: "رصيد الذكاء الاصطناعي الشهري خلص.", 413: "المشروع كبر على الوكيل حالياً.", 429: "استنى لحظة وجرّب تاني." };

export function Studio() {
  const [files, setFiles] = useState<Files>(STARTER);
  const [history, setHistory] = useState<{ files: Files; doc: Doc | null }[]>([]);
  const [tab, setTab] = useState<"preview" | "blocks" | StudioFile>("preview");
  const [input, setInput] = useState("");
  const [log, setLog] = useState<{ me: boolean; text: string }[]>([]);
  const [phase, setPhase] = useState<AgentPhase>("idle");
  const [pick, setPick] = useState(false);
  const [selected, setSelected] = useState("");
  const [loaded, setLoaded] = useState(false);
  const frame = useRef<HTMLIFrameElement>(null);
  const [lib, setLib] = useState<Library | null>(null);
  const [doc, setDoc] = useState<Doc | null>(null);
  const [layout, setLayout] = useState(0);
  useEffect(() => {
    fetch("/blocks/library.json").then((r) => r.json()).then(setLib).catch(() => setLib(null));
    try {
      const saved = JSON.parse(localStorage.getItem(DOC_KEY) ?? "null") as Doc | null;
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (saved?.blocks) setDoc(saved);
    } catch {}
  }, []);
  const remember = () => setHistory((h) => [...h.slice(-19), { files, doc }]);
  function setPage(next: Doc) {
    if (!lib) return;
    remember();
    setDoc(next);
    setFiles(pageFiles(next, lib));
    try {
      localStorage.setItem(DOC_KEY, JSON.stringify(next));
    } catch {}
  }
  function undo() {
    const last = history[history.length - 1];
    setFiles(last.files);
    setDoc(last.doc);
    setHistory(history.slice(0, -1));
    try {
      localStorage.setItem(DOC_KEY, JSON.stringify(last.doc));
    } catch {}
  }
  function runOps(ops: Op[]) {
    if (!lib) return;
    const current = doc ?? EMPTY;
    const r = applyOps(current, ops, lib, vocabOf(current.vocab));
    if (r.applied) setPage(r.doc);
  }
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
  const [view, setView] = useState<"chat" | "work">("chat");
  const [phone, setPhone] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => end.current?.scrollIntoView({ block: "end" }), [log, phase]);

  async function send() {
    const request = input.trim();
    if (!request || busy) return;
    setInput("");
    setLog((l) => [...l, { me: true, text: request }]);
    setPhase("thinking");
    const say = (text: string) => setLog((l) => [...l, { me: false, text }]);
    // Pages are edited as data; only code projects (like the cafe ordering template) are edited as files.
    const page = doc ?? (files["index.html"] === STARTER["index.html"] ? EMPTY : null);
    try {
      if (page && !lib) return say("المكوّنات لسه بتتحمّل، جرّب تاني.");
      const res = await fetch("/api/agent", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ mode: page ? "blocks" : "studio", messages: [{ role: "user", content: page && lib ? blocksPrompt(page, lib, selected ? `${request}\nSelected element: ${selected.slice(0, 300)}` : request) : studioPrompt(files, request, selected || undefined) }] }),
        signal: AbortSignal.timeout(60_000),
      });
      if (!res.ok) return say(ERRORS[res.status] ?? "Webby مش متاح دلوقتي، جرّب تاني.");
      setPhase("writing");
      const { reply } = (await res.json()) as { reply?: string };
      if (page && lib) {
        const answer = parseReply(reply ?? "");
        const r = applyOps(page, answer.ops, lib, vocabOf(page.vocab));
        if (!r.applied) return say(answer.say || "ما قدرتش أنفّذ الطلب، وضّحه أكتر.");
        setPhase("executing");
        setPage(r.doc);
        setSelected("");
        setTab("preview");
        await new Promise((res2) => setTimeout(res2, 1200));
        say(`${answer.say || "تم."} (${r.applied} تعديل)`);
        return;
      }
      const result = applyReply(files, reply ?? "");
      if (!result.changed.length) return say(result.errors.length ? "التعديل ما اتطبقش، اطلبه بشكل أوضح." : result.message || "ما غيّرتش حاجة.");
      setPhase("executing");
      remember();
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

  const icon = "grid size-10 place-items-center rounded-xl text-zinc-300 transition hover:bg-white/10 disabled:opacity-30 aria-pressed:bg-violet-500/25 aria-pressed:text-violet-200";
  const replace = (next: Files) => {
    remember();
    setDoc(null);
    try {
      localStorage.removeItem(DOC_KEY);
    } catch {}
    setFiles(next);
    setTab("preview");
    setView("work");
  };
  const STEPS = [
    ["thinking", "بيفهم طلبك ويقرأ الملفات", "solving"],
    ["writing", "بيكتب الكود", "composing"],
    ["executing", "بيطبّق التعديلات على المعاينة", "working"],
  ] as const;
  const step = STEPS.findIndex((x) => x[0] === phase);
  const IDEAS = ["صفحة هبوط لكافيه بمنيو متحرك", "خلّي التصميم داكن وفخم بتدرجات", "ضيف قسم آراء وخريطة وزرار واتساب", "حركات دخول ناعمة لكل الأقسام"];

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[#0b0b12] text-zinc-100">
      <header className="flex flex-wrap items-center gap-2 border-b border-white/10 px-3 py-2">
        <Link href="/dashboard" aria-label="رجوع" className={icon}><ArrowRight className="size-5" aria-hidden /></Link>
        <strong className="bg-gradient-to-l from-violet-300 via-fuchsia-300 to-orange-300 bg-clip-text text-lg text-transparent">Webby</strong>
        <div className="flex rounded-xl bg-white/5 p-1 lg:hidden">
          {([["chat", "المحادثة"], ["work", "الموقع"]] as const).map(([v, label]) => (
            <button key={v} type="button" aria-pressed={view === v} onClick={() => setView(v)} className="min-h-9 rounded-lg px-3 text-sm aria-pressed:bg-white/15">{label}</button>
          ))}
        </div>
        <div className="ms-auto flex flex-wrap items-center gap-2">
          <Link href="/dashboard/studio/manage" className="text-sm text-zinc-300 underline-offset-4 hover:underline">المنيو والطلبات</Link>
          <input value={slug} onChange={(e) => setSlug(e.target.value)} dir="ltr" placeholder="my-cafe" aria-label="عنوان الموقع" className="min-h-10 w-28 rounded-xl border border-white/10 bg-white/5 px-3 text-base sm:w-40" />
          <button type="button" disabled={publishing || busy} onClick={publish} className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-gradient-to-l from-violet-600 to-fuchsia-600 px-4 text-sm font-semibold shadow-lg shadow-violet-600/30 disabled:opacity-50">
            <Rocket className="size-4" aria-hidden />{publishing ? "بينشر…" : "انشر"}
          </button>
        </div>
        {published.url ? <a href={published.url} target="_blank" rel="noreferrer" className="w-full text-sm text-emerald-300 underline">اتنشر ✓ افتح الموقع</a> : null}
        {published.error ? <p role="alert" className="w-full text-sm text-red-300">{published.error}</p> : null}
      </header>

      <div className="flex min-h-0 flex-1">
        <section className={`${view === "chat" ? "flex" : "hidden"} min-h-0 w-full flex-col border-white/10 lg:flex lg:w-[26rem] lg:border-e`}>
          <div className="flex-1 space-y-4 overflow-y-auto p-4" aria-live="polite">
            {!log.length && !busy ? (
              <div className="flex flex-col items-center gap-4 pt-6 text-center">
                <ThinkingOrb state="composing" size={64} theme="dark" aria-hidden="true" />
                <h1 className="text-2xl font-bold">نبني إيه النهارده؟</h1>
                <p className="text-sm text-zinc-400">أنا Webby. اوصف موقعك وأنا أكتب الكود، وتعدّل معايا خطوة بخطوة.</p>
                <div className="grid w-full gap-2">
                  {IDEAS.map((idea) => (
                    <button key={idea} type="button" onClick={() => setInput(idea)} className="min-h-11 rounded-2xl border border-white/10 bg-white/5 px-4 text-start text-sm transition hover:border-violet-400/60 hover:bg-violet-500/10">{idea}</button>
                  ))}
                  <button type="button" onClick={() => replace(CAFE)} data-cafe="orders" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl border border-orange-400/40 bg-orange-500/10 px-4 text-sm font-semibold text-orange-200"><Coffee className="size-4" aria-hidden />كافيه بطلبات أونلاين</button>
                  <p className="pt-2 text-sm text-zinc-400">أو اختار قالب جاهز</p>
                  <div className="grid grid-cols-2 gap-2">
                    {PRESETS.map((t) => (
                      <button key={t.key} type="button" disabled={!lib} onClick={() => { if (lib) { setPage(fromPreset(t.key, layout, lib)); setLayout((layout + 1) % LAYOUT_COUNT); setView("work"); } }} className="min-h-12 rounded-2xl border border-white/10 bg-white/5 text-sm font-semibold hover:border-violet-400/60 disabled:opacity-40">{t.label}</button>
                    ))}
                  </div>
                </div>
              </div>
            ) : null}
            {log.map((m, i) =>
              m.me ? (
                <p key={i} className="ms-auto w-fit max-w-[85%] whitespace-pre-wrap rounded-2xl bg-violet-600 px-4 py-2 text-sm">{m.text}</p>
              ) : (
                <div key={i} className="flex gap-3">
                  <span className="mt-1 size-7 shrink-0 rounded-full bg-[conic-gradient(#ff6b4a,#7c5cff,#22c1c3,#ff6b4a)]" aria-hidden="true" />
                  <p className="whitespace-pre-wrap rounded-2xl border border-white/10 bg-white/5 px-4 py-2 text-sm leading-7">{m.text}</p>
                </div>
              ),
            )}
            {busy ? (
              <ol className="space-y-3 rounded-2xl border border-violet-400/30 bg-violet-500/10 p-4">
                {STEPS.map(([key, label, orb], i) => (
                  <li key={key} className={`flex items-center gap-3 text-sm ${i > step ? "opacity-35" : ""}`}>
                    <span className="grid size-6 place-items-center">
                      {i < step ? <Check className="size-4 text-emerald-300" aria-hidden /> : i === step ? <ThinkingOrb state={orb} size={20} theme="dark" aria-hidden="true" /> : <span className="size-2 rounded-full bg-white/30" />}
                    </span>
                    {i === step ? <TextShimmer className="[--base-color:#a1a1aa] [--base-gradient-color:#ffffff]">{label}</TextShimmer> : <span>{label}</span>}
                  </li>
                ))}
              </ol>
            ) : null}
            <div ref={end} />
          </div>
          <div className="p-3">
            <div className="rounded-3xl border border-white/15 bg-white/5 p-2 focus-within:border-violet-400">
              {selected ? (
                <button type="button" onClick={() => setSelected("")} className="mb-1 inline-flex items-center gap-1 rounded-full bg-violet-500/25 px-3 py-1 text-xs"><MousePointerClick className="size-3" aria-hidden />عنصر محدد<X className="size-3" aria-hidden /></button>
              ) : null}
              <textarea aria-label="طلبك" value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && window.matchMedia("(pointer: fine)").matches) { e.preventDefault(); void send(); } }} placeholder="اطلب أي تعديل…" rows={2} className="w-full resize-none bg-transparent px-2 text-base outline-none placeholder:text-zinc-500" />
              <div className="flex items-center gap-1">
                <button type="button" className={icon} aria-pressed={pick} aria-label="حدّد عنصر من الموقع" onClick={() => { setPick(!pick); setTab("preview"); setView("work"); }}><MousePointerClick className="size-5" aria-hidden /></button>
                <button type="button" className={icon} aria-label="تراجع" disabled={busy || !history.length} onClick={undo}><Undo2 className="size-5" aria-hidden /></button>
                <button type="button" className={icon} aria-label="مشروع جديد" disabled={busy} onClick={() => replace(STARTER)}><FilePlus2 className="size-5" aria-hidden /></button>
                <button type="button" aria-label="ابعت" onClick={send} disabled={busy || !input.trim()} className="ms-auto grid size-10 place-items-center rounded-full bg-white text-black disabled:opacity-30"><ArrowUp className="size-5" aria-hidden /></button>
              </div>
            </div>
          </div>
        </section>

        <section className={`${view === "work" ? "flex" : "hidden"} min-w-0 flex-1 flex-col lg:flex`}>
          <div className="flex items-center gap-1 overflow-x-auto px-3 py-2" dir="ltr">
            {(doc ? (["preview", "blocks"] as const) : (["preview", ...STUDIO_FILES] as const)).map((t) => (
              <button key={t} type="button" aria-pressed={tab === t} onClick={() => setTab(t)} className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-xl px-3 text-sm text-zinc-400 aria-pressed:bg-white/10 aria-pressed:text-white">
                {t === "preview" ? <Eye className="size-4" aria-hidden /> : <Code2 className="size-4" aria-hidden />}{t === "blocks" ? "الأقسام والتصميم" : t}
              </button>
            ))}
            <button type="button" className={`${icon} ml-auto shrink-0`} aria-label={phone ? "عرض كمبيوتر" : "عرض موبايل"} onClick={() => setPhone(!phone)}>{phone ? <Monitor className="size-5" aria-hidden /> : <Smartphone className="size-5" aria-hidden />}</button>
            <button type="button" className={`${icon} shrink-0`} aria-label="نزّل الموقع" onClick={download}><Download className="size-5" aria-hidden /></button>
          </div>
          {pick ? <p className="px-3 pb-2 text-sm text-violet-300">اضغط على أي عنصر في الموقع عشان تطلب تعديله.</p> : null}
          <div className="relative min-h-0 flex-1 bg-[radial-gradient(#ffffff14_1px,transparent_1px)] bg-[size:20px_20px] p-3">
            {tab === "preview" ? (
              <div className={`mx-auto h-full overflow-hidden rounded-2xl bg-white shadow-2xl shadow-violet-900/40 transition-all duration-500 ${phone ? "max-w-[390px] border-8 border-zinc-800" : "max-w-full"}`}>
                <iframe ref={frame} title="preview" sandbox="allow-scripts allow-popups allow-modals" srcDoc={bundle(files, pick)} className="h-full w-full" />
              </div>
            ) : tab === "blocks" ? (
              doc && lib ? <BlocksPanel doc={doc} lib={lib} onOps={runOps} /> : null
            ) : (
              <textarea aria-label={tab} dir="ltr" spellCheck={false} readOnly={busy} value={files[tab]} onChange={(e) => setFiles({ ...files, [tab]: e.target.value })} className="h-full w-full resize-none rounded-2xl border border-white/10 bg-[#11111b] p-4 font-mono text-[13px] leading-6 text-zinc-200 outline-none" />
            )}
            <SwarmCursors active={phase === "writing" || phase === "executing"} />
          </div>
        </section>
      </div>
    </div>
  );
}
