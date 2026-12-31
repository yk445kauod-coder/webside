"use client";

import { useEffect, useRef, useState } from "react";
import { ImagePlus, Loader2, Send } from "lucide-react";
import { imageToDataUrl } from "@/lib/image-upload";
import { listSlots, renderExtraPage, renderTemplate, type TemplateProps } from "@/lib/template-site";
import { normalizeMoves } from "@/lib/template-moves";
import { searchIcons } from "@/lib/icon-library";
import { MAX_PAGES, normalizePages, presetsFor, slugOf, type ExtraPage } from "@/lib/template-pages";
import { FONTS, fontsLink, menuCount, parseBulk, sanitizeCss, type TemplateMenu } from "@/lib/template-extras";
import { agentSystem, applyTplOps, honestReply, parseTplReply, templatePrompt } from "@/lib/template-agent";
import { runAgentLoop, type LoopResult } from "@/lib/agent-loop";
import { changeSection, listSections, sampleMenuSection, themeVars } from "@/lib/template-sections";
import { prepareTemplate } from "@/lib/template-site";
import { TEMPLATE_HTML } from "@/lib/template-html";
import { askAgent, askAgentStep, type AgentMessage } from "@/lib/ai-agent";
import { SwarmCursors, WebbyStatus, type AgentPhase } from "@/components/agent/webby-agent";
import { fillTemplate } from "@/lib/template-fill";
import { reportLink } from "@/lib/support";

type Tab = "images" | "fonts" | "menu" | "biz" | "ai" | "design" | "pages";
const TABS: [Tab, string][] = [["ai", "المساعد"], ["design", "التصميم"], ["pages", "الصفحات"], ["fonts", "الخطوط"], ["menu", "المنيو"], ["biz", "النشاط"], ["images", "الصور"]];
const EMPTY_MENU: TemplateMenu = { title: "", currency: "", categories: [] };

/**
 * Edits a whole ready-made template in place: the page is shown exactly as designed, and any text can be
 * clicked and typed over. Images are changed from the Images panel (or by tapping one). The frame is
 * sandboxed, so the template's own scripts and animations run but can't reach the editor.
 */
export function TemplateCanvas({ props, onChange, siteName }: { props: TemplateProps; onChange: (p: TemplateProps) => void; siteName?: string }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const latest = useRef(props);
  const [doc, setDoc] = useState(() => renderTemplate(props.templateKey, { ...props, siteName }, true));
  const [panel, setPanel] = useState(false);
  const [tab, setTab] = useState<Tab>("ai");
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const [slots] = useState(() => listSlots(props.templateKey));
  const [chat, setChat] = useState<(AgentMessage & { done?: number; undo?: TemplateProps })[]>([{ role: "assistant", content: "أنا Webby، اللي ببني موقعك. قولّي أعدّل إيه: نصوص، خط، ألوان، أو ضيف أصناف للمنيو." }]);
  const [busy, setBusy] = useState(false);
  const [phase, setPhase] = useState<AgentPhase>("idle");
  const [err, setErr] = useState<string | null>(null);
  const [bulk, setBulk] = useState("");
  const [qn, setQn] = useState("");
  const [qp, setQp] = useState("");
  const [qc, setQc] = useState("");
  const [menuNote, setMenuNote] = useState<{ msg: string; prev?: TemplateMenu } | null>(null);
  const [flashCat, setFlashCat] = useState<number | null>(null);
  const qnRef = useRef<HTMLInputElement>(null);
  const [prevPage, setPrevPage] = useState<string | null>(null);
  const [moveMode, setMoveMode] = useState(false);
  const [iq, setIq] = useState("");
  const [lastPg, setLastPg] = useState(0);
  const [q, setQ] = useState("");
  const [filling, setFilling] = useState(false);
  // Texts nobody has written for this site yet: they still read like the template's example business.
  const untouched = slots.texts.map((t, i) => i).filter((i) => /\p{L}{3}/u.test(slots.texts[i]) && props.texts?.[String(i)] === undefined);
  async function fillRest() {
    setFilling(true);
    setErr(null);
    const out = await fillTemplate({ templateKey: props.templateKey, name: siteName ?? "", lang: ar ? "ar" : "en", only: untouched });
    const n = Object.keys(out).length;
    if (n) apply({ ...latest.current, texts: { ...(latest.current.texts ?? {}), ...out } });
    else setErr("الذكاء الاصطناعي مش متاح دلوقتي. جرّب بعد شوية.");
    setFilling(false);
  }

  useEffect(() => {
    latest.current = props;
  });

  useEffect(() => {
    frame.current?.contentWindow?.postMessage({ ws: 2, move: moveMode }, "*");
  }, [moveMode, doc]);

  useEffect(() => {
    function onMessage(e: MessageEvent) {
      if (e.source !== frame.current?.contentWindow) return;
      const d = e.data as { ws?: number; t?: string; id?: number; v?: string; key?: string; x?: number; y?: number } | null;
      if (d && d.ws === 1 && d.t === "move" && typeof d.key === "string") {
        const mv = normalizeMoves({ ...(latest.current.moves ?? {}), [d.key]: { x: d.x, y: d.y } });
        onChange({ ...latest.current, moves: mv });
        return;
      }
      if (!d || d.ws !== 1 || typeof d.id !== "number") return;
      const cur = latest.current;
      if (d.t === "text" && typeof d.v === "string") {
        onChange({ ...cur, texts: { ...cur.texts, [d.id]: d.v.slice(0, 2000) } });
      } else if (d.t === "img") {
        setTab("images");
        setPanel(true);
      }
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [onChange]);

  function apply(next: TemplateProps) {
    latest.current = next;
    onChange(next);
    setDoc(renderTemplate(next.templateKey, { ...next, siteName }, true));
  }

  async function send(t: string) {
    t = t.trim();
    if (!t || busy) return;
    setChat((m) => [...m, { role: "user", content: t }]);
    setQ("");
    setBusy(true);
    setPhase("thinking");
    setErr(null);
    // Keeps the build animation visible for a moment after changes land.
    const show = async () => { setPhase("executing"); await new Promise((r) => setTimeout(r, 1500)); };
    try {
      const hist = chat.slice(1).map(({ role, content }) => ({ role, content }));
      const before = latest.current;
      // First choice: native tool calling (Vercel AI SDK on the router) in a multi-step loop. If the router cannot do it, the JSON path below still works.
      let viaTools: LoopResult | null = null;
      try {
        viaTools = await runAgentLoop({ system: agentSystem(slots.texts, before), history: hist, request: t, props: before, slotCount: slots.texts.length, imageCount: slots.images.length, step: (sys, msgs) => { setPhase(msgs.at(-1)?.role === "tool" ? "executing" : "thinking"); return askAgentStep(sys, msgs); } });
      } catch {
        viaTools = null;
      }
      if (viaTools && (viaTools.applied || viaTools.text)) {
        if (viaTools.applied) { apply(viaTools.props); await show(); }
        setChat((m) => [...m, { role: "assistant", content: honestReply(viaTools.text || "تمام.", viaTools.requested, viaTools.applied), done: viaTools.applied, undo: viaTools.applied ? before : undefined }]);
        return;
      }
      const base = [...hist, { role: "user" as const, content: `${templatePrompt(slots.texts, before)}\n\nOwner request: ${t}` }];
      setPhase("writing");
      const raw = await askAgent(base, undefined, "editor");
      const first = parseTplReply(raw);
      const { ops, parsed } = first;
      let reply = first.reply;
      let res = applyTplOps(before, ops, slots.texts.length, slots.images.length);
      let total = ops.length;
      // One repair round: tell the assistant exactly what was refused (or that its reply was not JSON) and let it fix it.
      if (!parsed || res.rejected.length) {
        const problem = !parsed ? "Your last reply was not valid JSON. Reply ONLY with the JSON object." : `These ops were refused:\n${res.rejected.join("\n")}\nSend ONLY corrected ops for the refused ones, using valid numbers.`;
        try {
          const raw2 = await askAgent([...base, { role: "assistant", content: raw }, { role: "user", content: problem }], undefined, "editor");
          const fix = parseTplReply(raw2);
          if (fix.parsed && fix.ops.length) {
            const r2 = applyTplOps(res.props, fix.ops, slots.texts.length, slots.images.length);
            res = { props: r2.props, applied: res.applied + r2.applied, rejected: r2.rejected };
            total += fix.ops.length;
            if (!parsed) reply = fix.reply;
          }
        } catch {
          /* keep the first result */
        }
      }
      if (res.applied) { apply(res.props); await show(); }
      setChat((m) => [...m, { role: "assistant", content: honestReply(reply, total, res.applied), done: res.applied, undo: res.applied ? before : undefined }]);
    } catch (e) {
      setErr((e as Error).message === "credits" ? "رصيد الذكاء الاصطناعي الشهري خلص. رقّي الباقة أو استنى الشهر الجديد." : (e as Error).message === "rate" ? "استنى لحظة وجرّب تاني." : "المساعد مش متاح دلوقتي. تقدر تعدّل بإيدك.");
    } finally {
      setBusy(false);
      setPhase("idle");
    }
  }

  const secs = listSections(prepareTemplate(TEMPLATE_HTML[props.templateKey] ?? ""));
  const vars = themeVars(props.templateKey);
  const hex6 = (c: string) => (/^#[0-9a-f]{6}$/i.test(c) ? c : /^#[0-9a-f]{3}$/i.test(c) ? "#" + c.slice(1).split("").map((x) => x + x).join("") : null);
  const moveSection = (i: number, a: string) => apply({ ...latest.current, sections: changeSection(latest.current.sections, secs, i, a) });
  const orderedSecs = (props.sections?.order.length === secs.length ? props.sections.order : secs.map((x) => x.i)).map((i) => secs[i]);

  const pgs: ExtraPage[] = props.pages ?? [];
  const setPages = (next: ExtraPage[]) => apply({ ...latest.current, pages: normalizePages(next) });
  const patchPage = (i: number, patch: Partial<ExtraPage>) => setPages(pgs.map((x, k) => (k === i ? { ...x, ...patch } : x)));
  const ar = props.dir === "rtl";
  const addPage = (title: string, body: string) => {
    let path = slugOf(title) || "page";
    while (pgs.some((x) => x.path === path) || path === "menu") path += "-2";
    setPages([...pgs, { path, title, body }]);
  };

  const menu = props.menu ?? EMPTY_MENU;
  const setMenu = (m: TemplateMenu) => {
    const has = m.categories.some((c) => c.items.length);
    let next: TemplateProps = { ...latest.current, menu: has ? m : undefined };
    if (has && !latest.current.menu) {
      // First real menu: hide the template's own sample menu so items are not shown twice (the owner can bring it back in the Design tab).
      const info = listSections(prepareTemplate(TEMPLATE_HTML[latest.current.templateKey] ?? ""));
      const sample = sampleMenuSection(latest.current.templateKey, info);
      if (sample !== null) next = { ...next, sections: changeSection(next.sections, info, sample, "hide") };
    }
    apply(next);
  };

  /** Applies a menu change, tells the owner what happened and keeps the previous menu so it can be undone. */
  function changeMenu(next: TemplateMenu, msg: string) {
    const prev = latest.current.menu;
    setMenu(next);
    setMenuNote({ msg, prev });
    const ci = next.categories.findIndex((c, i) => c.items.length !== (prev?.categories[i]?.items.length ?? 0));
    setFlashCat(ci >= 0 ? ci : null);
    setTimeout(() => setFlashCat(null), 1800);
  }
  const bulkAdds = bulk.trim() ? menuCount(parseBulk(bulk, menu)) - menuCount(props.menu) : 0;
  function quickAdd() {
    const name = qn.trim();
    if (!name) return;
    const before = menuCount(props.menu);
    const next = parseBulk((qc.trim() ? `# ${qc.trim()}\n` : "") + `${name} | ${qp.trim()}`, menu);
    if (menuCount(next) === before) return;
    changeMenu(next, `تمت إضافة «${name}»`);
    setQn("");
    setQp("");
    qnRef.current?.focus();
  }

  function patchItem(ci: number, ii: number, patch: Partial<TemplateMenu["categories"][number]["items"][number]>) {
    const m = latest.current.menu;
    if (!m) return;
    setMenu({ ...m, categories: m.categories.map((c, x) => (x === ci ? { ...c, items: c.items.map((it, k) => (k === ii ? { ...it, ...patch } : it)) } : c)) });
  }

  const [uploadErr, setUploadErr] = useState("");
  async function uploadImage(i: number, file: File | undefined) {
    if (!file) return;
    setUploadErr("");
    try {
      setImage(i, await imageToDataUrl(file));
    } catch (e) {
      setUploadErr(e instanceof Error ? e.message : "الرفع فشل.");
    }
  }

  function setImage(i: number, url: string) {
    const cur = latest.current;
    const next = { ...cur, images: { ...cur.images, [i]: url.trim() } };
    apply(next);
  }

  return (
    <div className="absolute inset-0 flex flex-col bg-[#F4F1EC]" dir="rtl">
      <div className="flex h-11 shrink-0 items-center justify-between gap-2 border-b border-line bg-surface px-3 text-sm">
        <p className="truncate text-muted">{moveMode ? "اسحب أي نص أو صورة لمكان تاني." : "اضغط على أي نص في الصفحة واكتب مكانه."}</p>
        <div className="flex shrink-0 items-center gap-1.5">
          <div className="hidden overflow-hidden rounded-lg border border-line sm:flex" role="group" aria-label="حجم المعاينة">
            {(["desktop", "mobile"] as const).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDevice(d)}
                aria-pressed={device === d}
                className={"px-3 py-1 text-xs font-medium " + (device === d ? "bg-ink text-white" : "text-muted hover:text-ink")}
              >
                {d === "desktop" ? "كمبيوتر" : "موبايل"}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setMoveMode((m) => !m)}
            aria-pressed={moveMode}
            className={"min-h-8 rounded-lg border px-3 py-1 text-xs font-semibold " + (moveMode ? "border-orange bg-orange text-white" : "border-line text-ink")}
          >
            تحريك
          </button>
          <button
            type="button"
            onClick={() => setPanel((o) => !o)}
            aria-expanded={panel}
            className="rounded-lg bg-orange px-3 py-1 text-xs font-semibold text-white"
          >
            أدوات
          </button>
        </div>
      </div>

      <div className="relative flex min-h-0 flex-1 justify-center overflow-auto">
        <iframe
          ref={frame}
          title="Template editor"
          srcDoc={doc}
          onLoad={() => frame.current?.contentWindow?.postMessage({ ws: 2, move: moveMode }, "*")}
          sandbox="allow-scripts"
          className={"h-full border-0 bg-white " + (device === "mobile" ? "w-[390px] shadow-ws" : "w-full")}
        />
        <SwarmCursors active={phase === "executing" || filling} />
        {panel ? (
          <aside className="absolute inset-y-0 start-0 z-10 flex w-full max-w-sm flex-col border-e border-line bg-surface shadow-ws">
            <link rel="stylesheet" href={fontsLink(FONTS.map((f) => f.name))} />
            <div className="flex items-center justify-between gap-1 border-b border-line px-2 py-2">
              <div className="flex min-w-0 gap-1 overflow-x-auto" role="tablist">
                {TABS.map(([k, label]) => (
                  <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
                    className={"min-h-10 shrink-0 rounded-lg px-3 text-sm font-semibold " + (tab === k ? "bg-ink text-white" : "text-muted")}>
                    {label}
                  </button>
                ))}
              </div>
              <button type="button" onClick={() => setPanel(false)} className="min-h-10 shrink-0 px-2 text-sm text-muted hover:text-ink">إغلاق</button>
            </div>

            {tab === "ai" ? (
              <div className="flex min-h-0 flex-1 flex-col">
                <div className="min-h-0 flex-1 space-y-2 overflow-y-auto p-3">
                  {untouched.length > 0 ? (
                    <div className="flex items-center justify-between gap-2 rounded-xl border border-line bg-white px-3 py-2 text-sm">
                      <span>{untouched.length} نص لسه من مثال القالب</span>
                      <button type="button" disabled={filling} onClick={() => void fillRest()} className="min-h-11 shrink-0 rounded-lg bg-ink px-3 font-medium text-canvas disabled:opacity-50">
                        {filling ? "بنكتب…" : "اكتبهم بالـAI"}
                      </button>
                    </div>
                  ) : null}
                  {chat.map((m, i) => (
                    <div key={i} className={m.role === "user" ? "ms-8" : "me-8"}>
                      <p className={m.role === "user" ? "rounded-xl bg-ink px-3 py-2 text-sm text-canvas" : "rounded-xl bg-orange/10 px-3 py-2 text-sm"}>{m.content}</p>
                      {m.done ? (
                        <p className="mt-1 flex items-center gap-3 text-xs text-muted">
                          اتنفّذ {m.done} تعديل
                          {m.undo ? (
                            <button
                              type="button"
                              className="min-h-11 px-2 font-medium text-copper hover:underline"
                              onClick={() => {
                                apply(m.undo as TemplateProps);
                                setChat((c) => c.map((x) => (x === m ? { ...x, undo: undefined, done: 0, content: x.content + "\n(اتراجع عنه)" } : x)));
                              }}
                            >
                              تراجع
                            </button>
                          ) : null}
                        </p>
                      ) : null}
                    </div>
                  ))}
                  {chat.length === 1 ? (
                    <div className="flex flex-wrap gap-2">
                      {["غيّر الخط لـ Cairo", "خلّي التصميم داكن", "اخفي قسم التقييمات", "ضيف 5 أصناف للمنيو", "اكتب عنوان أحسن"].map((h) => (
                        <button key={h} type="button" onClick={() => void send(h)} className="min-h-10 rounded-full border border-line bg-white px-3 text-xs font-semibold">{h}</button>
                      ))}
                    </div>
                  ) : null}
                  <WebbyStatus phase={phase} />
                  {err ? (
                    <p role="alert" className="text-sm text-danger">
                      {err}{" "}
                      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
                      <a href={reportLink("ai", "مشكلة في مساعد المحرر", `${props.templateKey} · ${err}`)} className="font-semibold underline">بلّغ التيم</a>
                    </p>
                  ) : null}
                </div>
                <form onSubmit={(e) => { e.preventDefault(); void send(q); }} className="flex gap-2 border-t border-line p-2">
                  <input value={q} onChange={(e) => setQ(e.target.value)} maxLength={300} placeholder="اطلب تعديل…" className="min-w-0 flex-1 rounded-xl border border-line bg-white px-3 py-2.5 text-base" />
                  <button type="submit" disabled={busy || !q.trim()} aria-label="إرسال" className="grid size-11 place-items-center rounded-xl bg-orange text-white disabled:opacity-40">
                    <Send className="size-5 rtl:-scale-x-100" aria-hidden />
                  </button>
                </form>
              </div>
            ) : null}

            {tab === "biz" ? (
              <div className="ws-scroll min-h-0 flex-1 space-y-3 overflow-y-auto p-3">
                <p className="text-xs text-muted">بيانات نشاطك — بتظهر في جوجل وفي وصف الموقع.</p>
                <label className="block text-sm font-semibold">وصف النشاط
                  <textarea value={props.biz?.about ?? ""} maxLength={300} rows={4} onChange={(e) => onChange({ ...latest.current, biz: { ...latest.current.biz, about: e.target.value } })} className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-2 text-base font-normal" />
                </label>
                <label className="block text-sm font-semibold">رقم التليفون
                  <input dir="ltr" value={props.biz?.phone ?? ""} maxLength={30} onChange={(e) => onChange({ ...latest.current, biz: { ...latest.current.biz, phone: e.target.value } })} className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-2.5 text-base font-normal" />
                </label>
                <label className="block text-sm font-semibold">العنوان
                  <input value={props.biz?.address ?? ""} maxLength={160} onChange={(e) => onChange({ ...latest.current, biz: { ...latest.current.biz, address: e.target.value } })} className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-2.5 text-base font-normal" />
                </label>
              </div>
            ) : null}

            {tab === "design" ? (
              <div className="ws-scroll min-h-0 flex-1 space-y-5 overflow-y-auto p-3">
                <div className="rounded-xl border border-line bg-white p-3">
                  <h3 className="mb-1 text-sm font-semibold text-ink">تحريك العناصر</h3>
                  <p className="mb-2 text-xs leading-6 text-muted">اضغط زر «تحريك» فوق، واسحب أي نص أو صورة. أو اطلب من المساعد: «نزّل العنوان شوية».</p>
                  <button type="button" disabled={!props.moves} onClick={() => apply({ ...latest.current, moves: undefined })} className="min-h-11 w-full rounded-lg border border-line text-sm font-semibold disabled:opacity-40">إرجاع كل العناصر لأماكنها</button>
                </div>
                <div>
                  <h3 className="mb-2 text-sm font-semibold text-ink">أقسام الصفحة</h3>
                  <ul className="space-y-1.5">
                    {orderedSecs.map((s) => {
                      const off = props.sections?.hidden.includes(s.i);
                      return (
                        <li key={s.i} className="flex items-center gap-1.5 rounded-xl border border-line bg-white p-1.5">
                          <span dir="auto" className={"min-w-0 flex-1 truncate px-1 text-start text-sm " + (off ? "text-muted line-through" : "")}>{s.label.replace(/&amp;/g, "&")}</span>
                          <button type="button" aria-label="لأعلى" onClick={() => moveSection(s.i, "up")} className="grid size-10 place-items-center rounded-lg border border-line">↑</button>
                          <button type="button" aria-label="لأسفل" onClick={() => moveSection(s.i, "down")} className="grid size-10 place-items-center rounded-lg border border-line">↓</button>
                          <button type="button" aria-pressed={!off} onClick={() => moveSection(s.i, off ? "show" : "hide")}
                            className={"min-h-10 rounded-lg px-3 text-xs font-semibold " + (off ? "bg-ink text-white" : "border border-line")}>{off ? "إظهار" : "إخفاء"}</button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-ink">الألوان</h3>
                    {props.theme ? <button type="button" onClick={() => apply({ ...latest.current, theme: undefined })} className="text-xs text-muted underline">رجّع الأصلي</button> : null}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {vars.map((v) => {
                      const cur = props.theme?.[v.name] ?? v.value;
                      const h = hex6(cur);
                      return h ? (
                        <label key={v.name} className="flex min-h-12 items-center gap-2 rounded-xl border border-line bg-white px-2 text-xs">
                          <input type="color" value={h} onChange={(e) => apply({ ...latest.current, theme: { ...(latest.current.theme ?? {}), [v.name]: e.target.value } })} className="size-8 shrink-0 cursor-pointer rounded border-0 bg-transparent p-0" />
                          <span dir="ltr" className="truncate text-muted">{v.name}</span>
                        </label>
                      ) : null;
                    })}
                  </div>
                </div>
              </div>
            ) : null}

            {tab === "pages" ? (
              <div className="ws-scroll min-h-0 flex-1 space-y-4 overflow-y-auto p-3">
                <p className="text-xs leading-6 text-muted">صفحات إضافية للموقع (من نحن، تواصل، أسئلة...). بتظهر للزوار كروابط تحت الصفحة الرئيسية. اكتب كل سطر بشكل: <span dir="ltr">{"# عنوان"}</span> · <span dir="ltr">{"- نقطة"}</span> · <span dir="ltr">{"![وصف](رابط صورة)"}</span> · <span dir="ltr">{"[زرار](رابط)"}</span> · <span dir="ltr">{"? سؤال | جواب"}</span></p>
                {pgs.map((pg, i) => (
                  <div key={pg.path} className="space-y-2 rounded-xl border border-line bg-white p-2.5">
                    <div className="flex items-center gap-2">
                      <input value={pg.title} maxLength={60} onChange={(e) => patchPage(i, { title: e.target.value })} aria-label="عنوان الصفحة" className="min-h-11 min-w-0 flex-1 rounded-lg border border-line px-3 text-base font-semibold" />
                      <button type="button" onClick={() => setPages(pgs.filter((_, k) => k !== i))} aria-label="حذف الصفحة" className="grid size-11 place-items-center rounded-lg border border-line text-red-600">✕</button>
                    </div>
                    <p dir="ltr" className="text-xs text-muted">/{pg.path}/</p>
                    <textarea value={pg.body} onFocus={() => setLastPg(i)} onChange={(e) => patchPage(i, { body: e.target.value })} rows={8} aria-label="محتوى الصفحة" className="w-full rounded-lg border border-line p-3 text-base leading-7" />
                    <button type="button" onClick={() => setPrevPage(renderExtraPage(latest.current, pg, "معاينة", "#"))} className="min-h-11 w-full rounded-lg border border-line text-sm font-semibold">معاينة الصفحة</button>
                  </div>
                ))}
                {pgs.length ? (
                  <div>
                    <h3 className="mb-2 text-sm font-semibold text-ink">أيقونات ورسومات مجانية</h3>
                    <input value={iq} onChange={(e) => setIq(e.target.value)} placeholder="ابحث: قهوة، شجرة، كمبيوتر..." aria-label="بحث الأيقونات" className="mb-2 min-h-11 w-full rounded-lg border border-line px-3 text-base" />
                    <div className="grid grid-cols-5 gap-2">
                      {searchIcons(iq, 40).map((ic) => (
                        <button key={ic.id} type="button" title={ic.id} onClick={() => { const k = Math.min(lastPg, pgs.length - 1); patchPage(k, { body: `${pgs[k].body.replace(/\n*$/, "")}\n![${ic.id}](icon:${ic.id})\n` }); }} className="grid aspect-square place-items-center rounded-lg border border-line bg-white p-1.5">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={ic.url} alt={ic.id} loading="lazy" className="size-full object-contain" />
                        </button>
                      ))}
                    </div>
                    <p className="mt-1 text-xs text-muted">الضغط على أيقونة بيضيفها لآخر صفحة اتعدلت.</p>
                  </div>
                ) : null}
                {pgs.length < MAX_PAGES ? (
                  <div>
                    <h3 className="mb-2 text-sm font-semibold text-ink">إضافة صفحة</h3>
                    <div className="flex flex-wrap gap-2">
                      {presetsFor(props.templateKey).map((pr) => (
                        <button key={pr.title} type="button" onClick={() => addPage(ar ? pr.ar : pr.title, ar ? pr.bodyAr : pr.body)} className="min-h-11 rounded-lg border border-line bg-white px-3 text-sm font-semibold">+ {ar ? pr.ar : pr.title}</button>
                      ))}
                      <button type="button" onClick={() => addPage(ar ? "صفحة جديدة" : "New page", "")} className="min-h-11 rounded-lg bg-ink px-3 text-sm font-semibold text-white">+ صفحة فاضية</button>
                    </div>
                  </div>
                ) : null}
              </div>
            ) : null}

            {tab === "fonts" ? (
              <div className="ws-scroll min-h-0 flex-1 space-y-4 overflow-y-auto p-3">
                {(["heading", "body"] as const).map((k) => (
                  <div key={k}>
                    <h3 className="mb-2 text-sm font-semibold text-ink">{k === "heading" ? "خط العناوين" : "خط النصوص"}</h3>
                    <div className="grid grid-cols-2 gap-2">
                      <button type="button" onClick={() => { const f = { ...(props.fonts ?? {}) }; delete f[k]; apply({ ...latest.current, fonts: f }); }}
                        className={"min-h-12 rounded-xl border px-2 text-sm " + (!props.fonts?.[k] ? "border-orange bg-orange/10" : "border-line")}>
                        الأصلي
                      </button>
                      {FONTS.map((f) => (
                        <button key={f.name} type="button" style={{ fontFamily: `'${f.name}', sans-serif` }}
                          onClick={() => apply({ ...latest.current, fonts: { ...(latest.current.fonts ?? {}), [k]: f.name } })}
                          className={"min-h-12 rounded-xl border px-2 text-base " + (props.fonts?.[k] === f.name ? "border-orange bg-orange/10" : "border-line")}>
                          {f.ar ? "أبجد " : "Aa "}
                          <span className="text-xs">{f.name}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
                <div>
                  <h3 className="mb-2 text-sm font-semibold text-ink">CSS مخصص (للمتقدمين)</h3>
                  <textarea dir="ltr" defaultValue={props.css ?? ""} rows={4} placeholder="h1 { color: #FD6B47; }"
                    onBlur={(e) => apply({ ...latest.current, css: sanitizeCss(e.target.value) })}
                    className="w-full rounded-xl border border-line bg-white p-2 font-mono text-xs" />
                </div>
              </div>
            ) : null}

            {tab === "menu" ? (
              <div className="ws-scroll min-h-0 flex-1 space-y-3 overflow-y-auto p-3">
                <p className="text-xs text-muted">المنيو بيتضاف كقسم في الصفحة: جريد بسكرول وبحث وتصنيفات.</p>
                <div role="status" aria-live="polite" className={"flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm " + (menuNote ? "bg-green-50 text-green-800" : "bg-canvas text-muted")}>
                  <span>{menuNote ? "✓ " + menuNote.msg : `${menuCount(props.menu)} صنف في ${menu.categories.length} تصنيف`}</span>
                  {menuNote ? (
                    <button type="button" onClick={() => { setMenu(menuNote.prev ?? EMPTY_MENU); setMenuNote(null); }} className="shrink-0 font-semibold underline">تراجع</button>
                  ) : null}
                </div>
                <div className="space-y-2 rounded-xl border border-line bg-white p-3">
                  <p className="text-xs font-semibold text-ink">إضافة صنف</p>
                  <div className="flex gap-2">
                    <input ref={qnRef} value={qn} onChange={(e) => setQn(e.target.value.slice(0, 80))} onKeyDown={(e) => e.key === "Enter" && quickAdd()} placeholder="اسم الصنف" className="min-w-0 flex-1 rounded-lg border border-line px-2 py-2 text-sm" />
                    <input value={qp} inputMode="decimal" onChange={(e) => setQp(e.target.value.slice(0, 12))} onKeyDown={(e) => e.key === "Enter" && quickAdd()} placeholder="السعر" className="w-20 rounded-lg border border-line px-2 py-2 text-sm" />
                  </div>
                  <input value={qc} list="ws-menu-cats" onChange={(e) => setQc(e.target.value.slice(0, 80))} placeholder="التصنيف (اختياري)" className="w-full rounded-lg border border-line px-2 py-2 text-sm" />
                  <datalist id="ws-menu-cats">{menu.categories.map((c, i) => <option key={i} value={c.name} />)}</datalist>
                  <button type="button" disabled={!qn.trim()} onClick={quickAdd} className="min-h-11 w-full rounded-xl bg-ink px-3 text-sm font-semibold text-white disabled:opacity-40">+ أضف الصنف</button>
                </div>
                {menuCount(props.menu) === 0 ? <p className="rounded-xl border border-dashed border-line p-3 text-center text-xs text-muted">لسه مفيش أصناف. أضف أول صنف فوق، أو الصق قايمتك كلها تحت مرة واحدة.</p> : null}
                <details className="rounded-xl border border-line">
                  <summary className="min-h-11 cursor-pointer px-3 py-2.5 text-sm font-semibold">عنوان المنيو والعملة والطلب أونلاين</summary>
                  <div className="space-y-2 p-3">
                    <div className="flex gap-2">
                      <input value={menu.title} onChange={(e) => setMenu({ ...menu, title: e.target.value.slice(0, 80) })} placeholder="عنوان القسم" className="min-w-0 flex-1 rounded-lg border border-line bg-white px-2 py-2 text-sm" />
                      <input value={menu.currency} onChange={(e) => setMenu({ ...menu, currency: e.target.value.slice(0, 10) })} placeholder="العملة" className="w-20 rounded-lg border border-line bg-white px-2 py-2 text-sm" />
                    </div>
                    <label className="flex min-h-11 items-center gap-2 rounded-lg border border-line bg-white px-3 text-sm">
                      <input type="checkbox" checked={menu.orders === true} onChange={(e) => setMenu({ ...menu, orders: e.target.checked })} className="size-5" />
                      <span>الطلب أونلاين: الزائر يضيف أصناف ويبعت الطلب (بيظهر في صفحة الطلبات)</span>
                    </label>
                  </div>
                </details>
                <label className="block text-xs font-semibold text-ink">أو الصق قايمة كاملة (سطر لكل صنف: الاسم | السعر | الوصف — وسطر # للتصنيف)</label>
                <textarea value={bulk} onChange={(e) => setBulk(e.target.value)} rows={5} placeholder={"# مشروبات\nكابتشينو | 65 | حليب مبخر\nإسبريسو | 45"} className="w-full rounded-xl border border-line bg-white p-2 text-sm" />
                <button type="button" disabled={bulkAdds <= 0} onClick={() => { changeMenu(parseBulk(bulk, menu), `تمت إضافة ${bulkAdds} صنف`); setBulk(""); }} className="min-h-11 w-full rounded-xl bg-ink px-3 text-sm font-semibold text-white disabled:opacity-40">{bulkAdds > 0 ? `أضف ${bulkAdds} صنف للمنيو` : "أضف للمنيو"}</button>
                {menu.categories.map((c, ci) => (
                  <details key={ci} open={flashCat === ci || undefined} className={"rounded-xl border transition-colors " + (flashCat === ci ? "border-green-500 bg-green-50" : "border-line")}>
                    <summary className="min-h-11 cursor-pointer px-3 py-2.5 text-sm font-semibold">{c.name || "بدون تصنيف"} ({c.items.length})</summary>
                    <ul className="max-h-72 divide-y divide-line overflow-y-auto">
                      {c.items.map((it, ii) => (
                        <li key={ii} className="flex items-center gap-2 px-3 py-2 text-sm">
                          <span className="min-w-0 flex-1 truncate">{it.name}</span>
                          <span className="shrink-0 text-muted">{it.price}</span>
                          <button type="button" aria-label="الأفضل" aria-pressed={it.rec} onClick={() => patchItem(ci, ii, { rec: !it.rec })} className={"grid size-9 place-items-center rounded-lg " + (it.rec ? "bg-orange/20" : "opacity-40")}>⭐</button>
                          <button type="button" aria-label="نفد" aria-pressed={it.off} onClick={() => patchItem(ci, ii, { off: !it.off })} className={"h-9 shrink-0 rounded-lg px-2 text-xs font-semibold " + (it.off ? "bg-danger/15 text-danger" : "text-muted")}>{it.off ? "نفد" : "متاح"}</button>
                          <button type="button" aria-label="حذف" onClick={() => changeMenu({ ...menu, categories: menu.categories.map((x, xi) => (xi === ci ? { ...x, items: x.items.filter((_, k) => k !== ii) } : x)) }, `تم حذف «${it.name}»`)} className="grid size-9 place-items-center rounded-lg text-danger">✕</button>
                        </li>
                      ))}
                    </ul>
                  </details>
                ))}
              </div>
            ) : null}

            {tab === "images" ? (
              <>
                <p className="px-4 pt-3 text-xs text-muted">ارفع صورة من جهازك أو الصق رابط (https). الصور المرفوعة بتتحفظ كملفات في موقعك لما تنشره.</p>
                {uploadErr ? <p role="alert" className="px-4 pt-2 text-xs text-red-600">{uploadErr}</p> : null}
                <ul className="ws-scroll min-h-0 flex-1 divide-y divide-line overflow-y-auto">
                  {slots.images.slice(0, 40).map((orig, i) => {
                    const cur = props.images[i] || orig;
                    return (
                      <li key={i} className="flex items-center gap-3 px-4 py-3">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={cur} alt="" className="h-12 w-16 shrink-0 rounded-md border border-line bg-canvas object-cover" />
                        <label className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-line text-ink hover:bg-canvas sm:h-9 sm:w-9" title="رفع صورة">
                          <ImagePlus className="h-4 w-4" aria-hidden />
                          <span className="sr-only">رفع صورة {i + 1}</span>
                          <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="sr-only" onChange={(e) => { void uploadImage(i, e.target.files?.[0]); e.target.value = ""; }} />
                        </label>
                        <input dir="ltr" type="url" key={(props.images[i] ?? "").slice(0, 40)} defaultValue={(props.images[i] ?? "").startsWith("data:") ? "" : (props.images[i] ?? "")} placeholder={(props.images[i] ?? "").startsWith("data:") ? "صورة مرفوعة ✓" : "https://…"} aria-label={`Image ${i + 1} URL`}
                          onBlur={(e) => { const v = e.target.value.trim(); if (v !== (props.images[i] ?? "") && !(v === "" && (props.images[i] ?? "").startsWith("data:"))) setImage(i, v); }}
                          className="min-w-0 flex-1 rounded-lg border border-line bg-canvas px-2 py-1.5 text-xs text-ink" />
                      </li>
                    );
                  })}
                </ul>
              </>
            ) : null}
          </aside>
        ) : null}
      </div>
      {prevPage ? (
        <div className="fixed inset-0 z-[70] flex flex-col bg-white">
          <button type="button" onClick={() => setPrevPage(null)} className="min-h-12 shrink-0 border-b border-line text-sm font-semibold">إغلاق المعاينة</button>
          <iframe title="معاينة الصفحة" srcDoc={prevPage} sandbox="allow-scripts" className="min-h-0 w-full flex-1 border-0" />
        </div>
      ) : null}
    </div>
  );
}
