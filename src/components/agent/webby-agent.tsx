"use client";

// Webby, the builder agent. The effects are open-source (see THIRD_PARTY_NOTICES.md):
// thinking-orbs (orb), motion-primitives (shimmer), perfect-cursors (cursor motion).
// The cursors visualise work in progress, they are not separate agents. Nothing here takes clicks.
import { useEffect, useRef } from "react";
import { ThinkingOrb } from "thinking-orbs";
import { PerfectCursor } from "perfect-cursors";
import { TextShimmer } from "./text-shimmer";

export type AgentPhase = "idle" | "thinking" | "writing" | "executing";

const PHASE = {
  thinking: { label: "Webby بيفكر…", orb: "solving" },
  writing: { label: "Webby بيكتب…", orb: "composing" },
  executing: { label: "Webby بينفّذ التعديلات…", orb: "working" },
} as const;

export function WebbyStatus({ phase }: { phase: AgentPhase }) {
  if (phase === "idle") return null;
  return (
    <div role="status" className="flex items-center gap-2 text-sm font-medium">
      <ThinkingOrb state={PHASE[phase].orb} size={20} theme="light" aria-hidden="true" />
      <TextShimmer>{PHASE[phase].label}</TextShimmer>
    </div>
  );
}

const SWARM = [
  { name: "Webby · التصميم", color: "#ff6b4a" },
  { name: "Webby · النصوص", color: "#7c5cff" },
  { name: "Webby · الأقسام", color: "#0e9f8e" },
  { name: "Webby · الصور", color: "#2f80ed" },
];

function Cursor({ name, color, index }: { name: string; color: string; index: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    const box = el?.parentElement;
    if (!el || !box) return;
    const pc = new PerfectCursor(([x, y]) => {
      el.style.transform = `translate(${x}px, ${y}px)`;
    });
    const move = () => pc.addPoint([Math.random() * Math.max(box.clientWidth - 140, 0), Math.random() * Math.max(box.clientHeight - 60, 0)]);
    move();
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return () => pc.dispose();
    const timer = setInterval(move, 550 + index * 90);
    return () => {
      clearInterval(timer);
      pc.dispose();
    };
  }, [index]);
  return (
    <span ref={ref} className="absolute start-auto left-0 top-0 flex items-start">
      <svg width="18" height="18" viewBox="0 0 18 18"><path d="M2 1l14 7-6 2-3 6z" fill={color} stroke="#fff" strokeWidth="1.2" /></svg>
      <b className="mt-3 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] text-white" style={{ background: color }}>{name}</b>
    </span>
  );
}

export function SwarmCursors({ active }: { active: boolean }) {
  if (!active) return null;
  return (
    <div dir="ltr" className="pointer-events-none absolute inset-0 z-[5] overflow-hidden" aria-hidden="true">
      {SWARM.map((c, i) => <Cursor key={c.name} index={i} {...c} />)}
    </div>
  );
}
