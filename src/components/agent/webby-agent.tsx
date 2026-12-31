"use client";

// Webby, the builder agent: orb, shimmering status and a "swarm" of cursors over the preview.
// The cursors are a visual effect for work in progress, not separate agents. Nothing here takes clicks.
export type AgentPhase = "idle" | "thinking" | "writing" | "executing";

const LABEL: Record<Exclude<AgentPhase, "idle">, string> = { thinking: "Webby بيفكر…", writing: "Webby بيكتب…", executing: "Webby بينفّذ التعديلات…" };

const CSS = `
.wb-orb{width:22px;height:22px;border-radius:50%;background:conic-gradient(#ff6b4a,#7c5cff,#22c1c3,#ff6b4a);animation:wb-spin 1.6s linear infinite;box-shadow:0 0 14px #7c5cff80}
.wb-orb[data-phase=thinking]{animation-duration:3s}.wb-orb[data-phase=executing]{animation-duration:.8s}
.wb-shimmer{background:linear-gradient(90deg,#8a8a99 30%,#ff6b4a 50%,#8a8a99 70%);background-size:200% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;animation:wb-shine 1.8s linear infinite}
.wb-cursor{position:absolute;display:flex;align-items:flex-start;gap:2px;animation:wb-roam 5s ease-in-out infinite alternate}
.wb-cursor b{margin-top:12px;padding:2px 8px;border-radius:999px;color:#fff;font-size:11px;white-space:nowrap}
@keyframes wb-spin{to{transform:rotate(360deg)}}
@keyframes wb-shine{to{background-position:-200% 0}}
@keyframes wb-roam{0%{translate:0 0}35%{translate:18vw 8vh}70%{translate:-8vw 20vh}100%{translate:10vw -6vh}}
@media (prefers-reduced-motion:reduce){.wb-orb,.wb-shimmer,.wb-cursor{animation:none}}
`;

export function WebbyStatus({ phase }: { phase: AgentPhase }) {
  if (phase === "idle") return null;
  return (
    <p role="status" className="flex items-center gap-2 text-sm font-medium">
      <style>{CSS}</style>
      <span className="wb-orb" data-phase={phase} aria-hidden="true" />
      <span className="wb-shimmer">{LABEL[phase]}</span>
    </p>
  );
}

const SWARM = [
  { name: "Webby · التصميم", color: "#ff6b4a", top: "18%", left: "25%" },
  { name: "Webby · النصوص", color: "#7c5cff", top: "38%", left: "62%" },
  { name: "Webby · الأقسام", color: "#0e9f8e", top: "62%", left: "30%" },
  { name: "Webby · الصور", color: "#2f80ed", top: "52%", left: "70%" },
];

export function SwarmCursors({ active }: { active: boolean }) {
  if (!active) return null;
  return (
    <div className="pointer-events-none absolute inset-0 z-[5] overflow-hidden" aria-hidden="true">
      <style>{CSS}</style>
      {SWARM.map((c, i) => (
        <span key={c.name} className="wb-cursor" style={{ top: c.top, left: c.left, animationDelay: `-${i * 1.3}s`, animationDuration: `${4 + i * 0.6}s` }}>
          <svg width="18" height="18" viewBox="0 0 18 18"><path d="M2 1l14 7-6 2-3 6z" fill={c.color} stroke="#fff" strokeWidth="1.2" /></svg>
          <b style={{ background: c.color }}>{c.name}</b>
        </span>
      ))}
    </div>
  );
}
