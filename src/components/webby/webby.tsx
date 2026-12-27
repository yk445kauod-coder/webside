"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Send, X } from "lucide-react";
import { askAgent, type AgentMessage } from "@/lib/ai-agent";
import { useLang } from "@/components/lang";
import { DEFAULT_PRICING } from "@/lib/pricing";
import { webbyShows, webbyText } from "./webby-logic";

type Expr = "idle" | "looking" | "thinking" | "happy" | "surprised" | "clicked";

const P = DEFAULT_PRICING.plans;
const FACTS = `WebSide builds simple websites for menus, catalogs and intro pages from ready templates, in Arabic or English. Plans (EGP): Menu ${P.menu.setup} once + ${P.menu.hosting}/month hosting, one site; Dynamic Catalog ${P.dynamic.setup} + ${P.dynamic.hosting}/month, one site; Agency plan ${P.agency.setup} + ${P.agency.hosting}/month, up to ${P.agency.sites} sites. Extra edit ${DEFAULT_PRICING.editFee} EGP, custom domain ${DEFAULT_PRICING.domainFee} EGP. Not included in any plan: full online store, online payment, mobile app.`;

function Face({ expr, dx, dy }: { expr: Expr; dx: number; dy: number }) {
  const eye = expr === "surprised" ? 8.5 : 7;
  const happy = expr === "happy" || expr === "clicked";
  return (
    <svg viewBox="0 0 120 120" width="100%" height="100%" aria-hidden="true" focusable="false">
      <g className="webby-body">
        {/* cursor-arrow antenna: the character's signature */}
        <path d="M60 6 L60 26" stroke="#152137" strokeWidth="4" strokeLinecap="round" />
        <path d="M60 2 L71 18 L63 16 L66 24 L61 26 L58 18 L52 22 Z" fill="#FD6B47" stroke="#152137" strokeWidth="3" strokeLinejoin="round" />
        {/* window-shaped body */}
        <rect x="14" y="28" width="92" height="74" rx="20" fill="#FEFCF9" stroke="#152137" strokeWidth="5" />
        <path d="M19 48 H101 V43 a15 15 0 0 0 -15 -15 H34 a15 15 0 0 0 -15 15 Z" fill="#FD6B47" />
        <circle cx="31" cy="39" r="3" fill="#FEFCF9" /><circle cx="42" cy="39" r="3" fill="#FEFCF9" />
        <rect x="26" y="102" width="16" height="8" rx="4" fill="#152137" /><rect x="78" y="102" width="16" height="8" rx="4" fill="#152137" />
        {/* eyes follow the pointer */}
        <g className="webby-eyes">
          {[42, 78].map((cx) => (
            <g key={cx}>
              <ellipse cx={cx} cy="72" rx="12" ry={happy ? 6 : 14} fill="#fff" stroke="#152137" strokeWidth="3" />
              {!happy && <circle cx={cx + dx} cy={72 + dy} r={eye} fill="#152137" />}
              {happy && <path d={`M${cx - 8} 74 Q${cx} 64 ${cx + 8} 74`} stroke="#152137" strokeWidth="4" fill="none" strokeLinecap="round" />}
            </g>
          ))}
        </g>
        {/* mouth */}
        {expr === "surprised" && <ellipse cx="60" cy="94" rx="5" ry="6" fill="#152137" />}
        {expr === "thinking" && <path d="M52 93 H68" stroke="#152137" strokeWidth="4" strokeLinecap="round" />}
        {(expr === "idle" || expr === "looking") && <path d="M52 92 Q60 98 68 92" stroke="#152137" strokeWidth="4" fill="none" strokeLinecap="round" />}
        {happy && <path d="M50 90 Q60 102 70 90 Z" fill="#152137" />}
        {expr === "thinking" && (
          <g fill="#FD6B47"><circle className="webby-dot" cx="100" cy="22" r="3" /><circle className="webby-dot d2" cx="108" cy="14" r="3.6" /><circle className="webby-dot d3" cx="116" cy="5" r="4.2" /></g>
        )}
      </g>
    </svg>
  );
}

/** Webby: the small interactive assistant. Eyes follow the pointer; clicking opens a chat on the existing AI backend. */
export function Webby() {
  const path = usePathname() ?? "/";
  const lang = useLang();
  const T = webbyText(lang);
  const [open, setOpen] = useState(false);
  const [expr, setExpr] = useState<Expr>("idle");
  const [eyes, setEyes] = useState({ dx: 0, dy: 0 });
  const [msgs, setMsgs] = useState<AgentMessage[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const btn = useRef<HTMLButtonElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const end = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fine = useRef(false);

  const flash = useCallback((e: Expr, ms = 1400) => {
    setExpr(e);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setExpr("idle"), ms);
  }, []);

  useEffect(() => {
    fine.current = window.matchMedia("(pointer: fine)").matches;
    if (!fine.current) return;
    let raf = 0;
    const move = (ev: PointerEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const r = btn.current?.getBoundingClientRect();
        if (!r) return;
        const x = ev.clientX - (r.left + r.width / 2), y = ev.clientY - (r.top + r.height / 2);
        const d = Math.hypot(x, y) || 1, k = Math.min(1, d / 160) * 5;
        setEyes({ dx: Math.round((x / d) * k * 10) / 10, dy: Math.round((y / d) * k * 10) / 10 });
      });
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => { window.removeEventListener("pointermove", move); cancelAnimationFrame(raf); };
  }, []);

  useEffect(() => { if (open) input.current?.focus(); }, [open]);
  useEffect(() => { end.current?.scrollIntoView({ block: "end" }); }, [msgs, busy]);
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); btn.current?.focus(); } };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [open]);

  async function send(raw: string) {
    const t = raw.trim().slice(0, 400);
    if (!t || busy) return;
    const next: AgentMessage[] = [...msgs, { role: "user", content: t }];
    setMsgs(next); setText(""); setBusy(true); setErr(""); setExpr("thinking");
    try {
      const hist = next.slice(0, -1).map(({ role, content }) => ({ role, content }));
      const prompt = `You are Webby, WebSide's small friendly assistant. Answer in the user's language (simple Egyptian Arabic if they write Arabic), in 1-3 short sentences, plain text, no JSON, no markdown. Only state facts from this list; if unsure say so and point to the Pricing page or Support. ${FACTS}\n\nUser: ${t}`;
      const out = await askAgent([...hist, { role: "user", content: prompt }], undefined, "editor");
      let reply = out.trim();
      try { const j = JSON.parse(/\{[\s\S]*\}/.exec(reply)?.[0] ?? ""); if (typeof j.reply === "string") reply = j.reply; } catch { /* plain text */ }
      setMsgs([...next, { role: "assistant", content: reply.slice(0, 700) || T.unsure }]);
      flash("happy", 1800);
    } catch (e) {
      setErr((e as Error).message === "rate" ? T.rate : T.down);
      flash("surprised", 1800);
    } finally { setBusy(false); setExpr((x) => (x === "thinking" ? "idle" : x)); }
  }

  if (!webbyShows(path)) return null;
  const shown: Expr = open && !busy && expr === "idle" ? "looking" : expr;
  return (
    <div className="webby-root" dir={lang === "ar" ? "rtl" : "ltr"}>
      <style>{CSS}</style>
      {open && (
        <div role="dialog" aria-modal="false" aria-label={T.title} className="webby-panel">
          <div className="webby-head">
            <strong>{T.title}</strong>
            <button type="button" onClick={() => { setOpen(false); btn.current?.focus(); }} aria-label={T.close}><X size={18} aria-hidden /></button>
          </div>
          <div className="webby-log" aria-live="polite">
            {msgs.length === 0 && (
              <>
                <p className="webby-bot">{T.hello}</p>
                <div className="webby-hints">{T.hints.map((h) => <button key={h} type="button" onClick={() => void send(h)}>{h}</button>)}</div>
              </>
            )}
            {msgs.map((m, i) => <p key={i} className={m.role === "user" ? "webby-me" : "webby-bot"}>{m.content}</p>)}
            {busy && <p className="webby-bot webby-wait">{T.thinking}</p>}
            {err && <p role="alert" className="webby-err">{err}</p>}
            <div ref={end} />
          </div>
          <form onSubmit={(e) => { e.preventDefault(); void send(text); }} className="webby-form">
            <input ref={input} value={text} onChange={(e) => setText(e.target.value)} maxLength={400} placeholder={T.placeholder} aria-label={T.placeholder} />
            <button type="submit" disabled={busy || !text.trim()} aria-label={T.send}><Send size={18} className="rtl:-scale-x-100" aria-hidden /></button>
          </form>
        </div>
      )}
      <button
        ref={btn}
        type="button"
        className={"webby-btn" + (expr === "clicked" ? " bump" : "")}
        aria-label={open ? T.close : T.open}
        aria-expanded={open}
        onClick={() => { if (open) { setOpen(false); return; } flash("clicked", 900); setOpen(true); }}
        onPointerEnter={() => { if (!open && expr === "idle") flash("happy", 900); }}
      >
        <Face expr={shown} dx={eyes.dx} dy={eyes.dy} />
      </button>
    </div>
  );
}

const CSS = `
.webby-root{position:fixed;inset-inline-end:14px;bottom:calc(14px + env(safe-area-inset-bottom));z-index:40;display:flex;flex-direction:column;align-items:flex-end;gap:10px;pointer-events:none}
.webby-root>*{pointer-events:auto}
.webby-btn{width:64px;height:64px;padding:0;border:0;background:transparent;cursor:pointer;border-radius:20px;filter:drop-shadow(0 6px 10px rgba(21,33,55,.25))}
.webby-btn:focus-visible{outline:3px solid #152137;outline-offset:3px}
.webby-btn .webby-body{transform-origin:60px 100px;animation:webby-float 3.6s ease-in-out infinite}
.webby-btn.bump .webby-body{animation:webby-bump .5s ease}
.webby-btn .webby-eyes{animation:webby-blink 5s infinite;transform-origin:60px 72px}
.webby-dot{animation:webby-dot 1s infinite}.webby-dot.d2{animation-delay:.2s}.webby-dot.d3{animation-delay:.4s}
@keyframes webby-float{50%{transform:translateY(-3px)}}
@keyframes webby-bump{30%{transform:scale(1.12,.9)}60%{transform:scale(.96,1.08)}}
@keyframes webby-blink{0%,92%,100%{transform:scaleY(1)}96%{transform:scaleY(.1)}}
@keyframes webby-dot{50%{opacity:.25}}
@media (prefers-reduced-motion:reduce){.webby-btn .webby-body,.webby-btn.bump .webby-body,.webby-btn .webby-eyes,.webby-dot{animation:none}}
.webby-panel{width:min(360px,calc(100vw - 28px));height:min(460px,calc(100dvh - 120px));display:flex;flex-direction:column;background:#FEFCF9;color:#152137;border:2px solid #152137;border-radius:18px;box-shadow:0 18px 40px -12px rgba(21,33,55,.45);overflow:hidden}
.webby-head{display:flex;align-items:center;justify-content:space-between;padding:10px 12px;background:#FD6B47;color:#152137;font-weight:700}
.webby-head button{display:grid;place-items:center;min-width:36px;min-height:36px;border:0;background:transparent;color:inherit;cursor:pointer;border-radius:10px}
.webby-log{flex:1;min-height:0;overflow-y:auto;padding:12px;display:flex;flex-direction:column;gap:8px}
.webby-log p{margin:0;padding:8px 12px;border-radius:14px;font-size:14px;line-height:1.55;max-width:88%;overflow-wrap:anywhere}
.webby-bot{background:#F3EFE8;align-self:flex-start}.webby-me{background:#152137;color:#FEFCF9;align-self:flex-end}
.webby-wait{opacity:.7}.webby-err{background:#fde8e4;color:#8a2a14}
.webby-hints{display:flex;flex-wrap:wrap;gap:6px}
.webby-hints button{min-height:36px;padding:0 12px;border:1px solid #d9d2c5;border-radius:999px;background:#fff;font-size:13px;font-weight:600;cursor:pointer;color:inherit}
.webby-form{display:flex;gap:8px;padding:8px;border-top:1px solid #e6dfd2}
.webby-form input{flex:1;min-width:0;min-height:44px;padding:0 12px;border:1px solid #d9d2c5;border-radius:12px;font-size:16px;background:#fff;color:inherit}
.webby-form button{width:44px;min-height:44px;border:0;border-radius:12px;background:#FD6B47;color:#fff;display:grid;place-items:center;cursor:pointer}
.webby-form button:disabled{opacity:.4;cursor:default}
`;
