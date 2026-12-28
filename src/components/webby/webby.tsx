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
  const happy = expr === "happy" || expr === "clicked";
  const wide = expr === "surprised";
  return (
    <svg viewBox="0 -8 120 128" width="100%" height="100%" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id="wb-body" cx="35%" cy="25%" r="85%"><stop offset="0" stopColor="#FF9473" /><stop offset=".55" stopColor="#FD6B47" /><stop offset="1" stopColor="#E4502D" /></radialGradient>
      </defs>
      <ellipse cx="60" cy="112" rx="30" ry="5" fill="#152137" opacity=".18" />
      <g className="webby-body">
        {/* antenna with a live "agent" light */}
        <path d="M60 24 Q60 12 66 8" stroke="#152137" strokeWidth="4" strokeLinecap="round" fill="none" />
        <circle className={expr === "thinking" ? "webby-pulse" : ""} cx="67" cy="7" r="6" fill={expr === "thinking" ? "#FFD36B" : "#7FD6A8"} stroke="#152137" strokeWidth="3" />
        {/* arms */}
        <circle className={happy ? "webby-wave" : ""} cx="12" cy="72" r="9" fill="#E4502D" stroke="#152137" strokeWidth="4" />
        <circle cx="108" cy="72" r="9" fill="#E4502D" stroke="#152137" strokeWidth="4" />
        {/* body */}
        <rect x="16" y="24" width="88" height="82" rx="34" fill="url(#wb-body)" stroke="#152137" strokeWidth="5" />
        <path d="M30 40 Q40 31 54 31" stroke="#fff" strokeOpacity=".55" strokeWidth="5" strokeLinecap="round" fill="none" />
        {/* face screen */}
        <rect x="26" y="46" width="68" height="42" rx="20" fill="#152137" />
        <g className="webby-eyes">
          {[45, 75].map((cx) => (
            <g key={cx}>
              {happy ? (
                <path d={`M${cx - 8} 70 Q${cx} 58 ${cx + 8} 70`} stroke="#FEFCF9" strokeWidth="5" strokeLinecap="round" fill="none" />
              ) : (
                <>
                  <ellipse cx={cx + dx * 0.9} cy={67 + dy * 0.9} rx={wide ? 8 : 7} ry={wide ? 10 : 9} fill="#FEFCF9" />
                  <circle cx={cx + dx * 0.9 + 2} cy={64 + dy * 0.9} r="2.3" fill="#152137" />
                </>
              )}
            </g>
          ))}
          {expr === "idle" || expr === "looking" ? <path d="M54 80 Q60 84 66 80" stroke="#FEFCF9" strokeWidth="3.5" strokeLinecap="round" fill="none" /> : null}
          {happy ? <path d="M52 78 Q60 88 68 78 Z" fill="#FEFCF9" /> : null}
          {wide ? <ellipse cx="60" cy="81" rx="4" ry="5" fill="#FEFCF9" /> : null}
          {expr === "thinking" ? <path d="M54 81 H66" stroke="#FEFCF9" strokeWidth="3.5" strokeLinecap="round" /> : null}
        </g>
        <circle cx="31" cy="82" r="4" fill="#FF9473" opacity=".0" />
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
      const prompt = `Facts you may use:\n${FACTS}\n\nUser: ${t}`;
      const out = await askAgent([...hist, { role: "user", content: prompt }], undefined, "webby");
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
.webby-btn{width:72px;height:72px;padding:0;border:0;background:transparent;cursor:pointer;border-radius:20px;filter:drop-shadow(0 6px 10px rgba(21,33,55,.25))}
.webby-btn:focus-visible{outline:3px solid #152137;outline-offset:3px}
.webby-btn .webby-body{transform-origin:60px 100px;animation:webby-float 3.6s ease-in-out infinite}
.webby-btn.bump .webby-body{animation:webby-bump .5s ease}
.webby-btn .webby-eyes{animation:webby-blink 5s infinite;transform-origin:60px 72px}
.webby-pulse{animation:webby-dot .8s infinite}.webby-wave{transform-origin:12px 72px;animation:webby-wave .6s ease-in-out 2}
@keyframes webby-float{50%{transform:translateY(-3px)}}
@keyframes webby-bump{30%{transform:scale(1.12,.9)}60%{transform:scale(.96,1.08)}}
@keyframes webby-blink{0%,92%,100%{transform:scaleY(1)}96%{transform:scaleY(.1)}}
@keyframes webby-dot{50%{opacity:.3}}
@keyframes webby-wave{50%{transform:translateY(-8px) rotate(-20deg)}}
@media (prefers-reduced-motion:reduce){.webby-btn .webby-body,.webby-btn.bump .webby-body,.webby-btn .webby-eyes,.webby-pulse,.webby-wave{animation:none}}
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
