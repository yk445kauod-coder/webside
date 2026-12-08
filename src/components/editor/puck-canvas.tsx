"use client";

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { Puck, createUsePuck } from "@puckeditor/core";
import "@puckeditor/core/puck.css";
import { FileText, LayoutList, Monitor, MousePointerClick, Palette, Pencil, Plus, Redo2, Smartphone, Sparkles, Tablet, Undo2, X } from "lucide-react";
import { conf } from "@/puck";
import { toItems } from "@/puck/legacy";
import { AiEditChat } from "@/components/editor/ai-edit-chat";
import type { Item } from "@/lib/site-agent";
import type { AnyBlock } from "@/lib/types/blocks";

const usePuck = createUsePuck();

/** Plain-Arabic names for the block library, so the owner never has to read English. */
const AR: Record<string, string> = {
  Hero: "الغلاف الرئيسي", FeatureGrid: "شبكة مميزات", Card: "كارت", CTA: "دعوة لإجراء", FAQ: "أسئلة شائعة",
  Steps: "خطوات", FeatureSplit: "صورة ونص", Bento: "مربعات", Logos: "شعارات", Stats: "أرقام",
  Grid: "شبكة", Flex: "صف", Space: "مسافة", Heading: "عنوان", Text: "نص", Button: "زر",
  Menu: "قائمة / منيو", Contact: "تواصل", Image: "صورة", Theme: "الألوان والخط",
  DataForm: "نموذج بيانات (باكند)", DataList: "قائمة بيانات (باكند)",
};
const CONFIG = {
  ...conf,
  components: Object.fromEntries(Object.entries(conf.components).map(([k, v]) => [k, { ...(v as object), label: AR[k] ?? (v as { label?: string }).label ?? k }])),
};

type Tab = "add" | "layers" | "edit" | "ai" | null;
const TabCtx = createContext<(t: Tab) => void>(() => {});

function useIsPhone() {
  const [phone, setPhone] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 1023px)");
    const on = () => setPhone(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return phone;
}

/** Tapping a block adds it to the end of the page, so adding never needs a drag. */
function TapToAdd({ name, children }: { name: string; children: ReactNode }) {
  const dispatch = usePuck((s) => s.dispatch);
  const count = usePuck((s) => s.appState.data.content.length);
  const setTab = useContext(TabCtx);
  return (
    <div className="cursor-pointer" onClick={() => {
      dispatch({ type: "insert", componentType: name, destinationIndex: count, destinationZone: "root:default-zone" });
      setTab(null);
    }}>{children}</div>
  );
}

const AiCtx = createContext<{ slug?: string; dynamic?: boolean }>({});

function AiPanel() {
  const { slug, dynamic } = useContext(AiCtx);
  const content = usePuck((s) => s.appState.data.content) as unknown as Item[];
  const dispatch = usePuck((s) => s.dispatch);
  return <AiEditChat slug={slug} dynamic={dynamic} items={content} onItems={(next) => dispatch({ type: "setData", data: { content: next as never } })} />;
}

const TABS: { id: Exclude<Tab, null>; label: string; Icon: typeof Plus }[] = [
  { id: "add", label: "إضافة", Icon: Plus },
  { id: "layers", label: "ترتيب", Icon: LayoutList },
  { id: "edit", label: "تعديل", Icon: Pencil },
  { id: "ai", label: "مساعد AI", Icon: Sparkles },
];

/** Phone layout: page on top, one tool sheet below, a big always-visible tab bar at the bottom. */
function PhoneShell({ tab, setTab }: { tab: Tab; setTab: (t: Tab) => void }) {
  const selected = usePuck((s) => s.selectedItem);
  // Tapping a block in the page opens its fields.
  useEffect(() => { if (selected) setTab("edit"); }, [selected?.props?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div dir="rtl" className="flex h-full flex-col bg-canvas">
      <div className="relative min-h-0 flex-1 overflow-hidden"><Puck.Preview /></div>
      {tab ? (
        <section className="flex h-[46dvh] min-h-0 flex-col border-t border-line bg-surface shadow-[0_-8px_24px_rgba(0,0,0,.12)]">
          <div className="flex items-center justify-between px-3 py-1.5">
            <p className="text-sm font-bold">{TABS.find((t) => t.id === tab)?.label}</p>
            <button type="button" onClick={() => setTab(null)} aria-label="إغلاق" className="grid size-10 place-items-center rounded-lg"><X className="size-5" aria-hidden /></button>
          </div>
          <div className="ws-phone-tool min-h-0 flex-1 overflow-y-auto">
            {tab === "add" ? <Puck.Components /> : null}
            {tab === "layers" ? <Puck.Outline /> : null}
            {tab === "edit" ? (selected ? <Puck.Fields /> : <p className="p-4 text-sm text-muted">اضغط على أي جزء في الصفحة فوق عشان تعدّله.</p>) : null}
            {tab === "ai" ? <AiPanel /> : null}
          </div>
        </section>
      ) : null}
      <nav className="grid grid-cols-4 border-t border-line bg-white pb-[env(safe-area-inset-bottom)]" aria-label="أدوات المحرر">
        {TABS.map(({ id, label, Icon }) => (
          <button key={id} type="button" onClick={() => setTab(tab === id ? null : id)} aria-pressed={tab === id}
            className={"flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs font-semibold " + (tab === id ? "text-orange" : "text-ink")}>
            <Icon className="size-5" aria-hidden />{label}
          </button>
        ))}
      </nav>
    </div>
  );
}

type DTab = "add" | "layers" | "pages" | "design" | "ai";
const DTABS: { id: DTab; label: string; Icon: typeof Plus }[] = [
  { id: "add", label: "إضافة", Icon: Plus },
  { id: "layers", label: "ترتيب", Icon: LayoutList },
  { id: "pages", label: "الصفحات", Icon: FileText },
  { id: "design", label: "التصميم", Icon: Palette },
  { id: "ai", label: "مساعد AI", Icon: Sparkles },
];
const DEVICES = [
  { id: "desktop", label: "كمبيوتر", width: "100%", Icon: Monitor },
  { id: "tablet", label: "تابلت", width: "768px", Icon: Tablet },
  { id: "phone", label: "موبايل", width: "390px", Icon: Smartphone },
] as const;

/** Desktop: tools on the start side, the page in the middle, the selected block's settings on the end side. */
function DesktopShell({ pages, design }: { pages: ReactNode; design: ReactNode }) {
  const [tab, setTab] = useState<DTab>("add");
  const [dev, setDev] = useState<(typeof DEVICES)[number]["id"]>("desktop");
  const selected = usePuck((s) => s.selectedItem);
  const history = usePuck((s) => s.history);
  const width = DEVICES.find((d) => d.id === dev)?.width ?? "100%";
  const iconBtn = "grid size-9 place-items-center rounded-lg text-ink transition-colors hover:bg-ink-soft disabled:opacity-30";
  return (
    <div dir="rtl" className="flex h-full bg-canvas">
      <nav aria-label="أدوات المحرر" className="flex w-[72px] shrink-0 flex-col items-stretch gap-1 border-e border-line bg-surface p-1.5">
        {DTABS.map(({ id, label, Icon }) => (
          <button key={id} type="button" onClick={() => setTab(id)} aria-pressed={tab === id} title={label}
            className={"flex flex-col items-center gap-1 rounded-xl px-1 py-2.5 text-[11px] font-semibold transition-colors " + (tab === id ? "bg-copper-soft text-copper" : "text-ink hover:bg-ink-soft")}>
            <Icon className="size-5" aria-hidden />{label}
          </button>
        ))}
      </nav>
      <aside className="flex w-[300px] shrink-0 flex-col border-e border-line bg-surface">
        <p className="border-b border-line px-4 py-3 text-sm font-bold">{DTABS.find((t) => t.id === tab)?.label}</p>
        <div className="ws-phone-tool ws-scroll min-h-0 flex-1 overflow-y-auto">
          {tab === "add" ? <Puck.Components /> : null}
          {tab === "layers" ? <Puck.Outline /> : null}
          {tab === "pages" ? pages : null}
          {tab === "design" ? design : null}
          {tab === "ai" ? <AiPanel /> : null}
        </div>
      </aside>
      <main className="flex min-w-0 flex-1 flex-col">
        <div className="flex h-12 shrink-0 items-center justify-between gap-2 border-b border-line bg-surface px-3">
          <div className="flex items-center gap-1" role="group" aria-label="حجم المعاينة">
            {DEVICES.map(({ id, label, Icon }) => (
              <button key={id} type="button" onClick={() => setDev(id)} aria-pressed={dev === id} title={label}
                className={"grid size-9 place-items-center rounded-lg transition-colors " + (dev === id ? "bg-ink text-canvas" : "text-ink hover:bg-ink-soft")}>
                <Icon className="size-[18px]" aria-hidden />
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1">
            <button type="button" className={iconBtn} title="تراجع" aria-label="تراجع" disabled={!history.hasPast} onClick={() => history.back()}><Undo2 className="size-[18px] rtl:-scale-x-100" aria-hidden /></button>
            <button type="button" className={iconBtn} title="إعادة" aria-label="إعادة" disabled={!history.hasFuture} onClick={() => history.forward()}><Redo2 className="size-[18px] rtl:-scale-x-100" aria-hidden /></button>
          </div>
        </div>
        <div className="min-h-0 flex-1 overflow-auto bg-[radial-gradient(circle,rgba(0,0,0,.06)_1px,transparent_1px)] [background-size:18px_18px] p-4">
          <div style={{ width, maxWidth: "100%" }} className="mx-auto h-full min-h-[480px] overflow-hidden rounded-2xl border border-line bg-white shadow-ws transition-[width] duration-300">
            <Puck.Preview />
          </div>
        </div>
      </main>
      <aside className="flex w-[320px] shrink-0 flex-col border-s border-line bg-surface">
        <p className="flex items-center gap-2 border-b border-line px-4 py-3 text-sm font-bold"><Pencil className="size-4 text-muted" aria-hidden />خصائص العنصر</p>
        <div className="ws-scroll min-h-0 flex-1 overflow-y-auto">
          {selected ? <Puck.Fields /> : (
            <div className="grid place-items-center gap-3 p-8 text-center text-sm text-muted">
              <MousePointerClick className="size-8" aria-hidden />
              اضغط على أي جزء في الصفحة عشان تعدّل نصه وألوانه وإعداداته هنا.
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}

/**
 * Puck (MIT) is the editor, with its own block library. Pages are stored as Puck items
 * ({type, props}); old WebSide blocks are converted on load so existing sites keep working.
 * Stored in pages.blocks, so autosave, revisions, SUDO review and publishing are unchanged.
 */
export function PuckCanvas({ pageKey, blocks, onBlocks, slug, dynamic, pages, design }: { pageKey: string; blocks: AnyBlock[]; onBlocks: (blocks: AnyBlock[]) => void; slug?: string; dynamic?: boolean; pages?: ReactNode; design?: ReactNode }) {
  // Only re-seed Puck when the page changes, never on our own edits.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const initial = useMemo(() => ({ root: { props: {} }, content: toItems(blocks as unknown[]) }), [pageKey]);
  const phone = useIsPhone();
  const [tab, setTab] = useState<Tab>(null);
  return (
    <TabCtx.Provider value={setTab}>
      <AiCtx.Provider value={{ slug, dynamic }}>
      <div className="ws-puck absolute inset-0">
        <Puck
          key={pageKey}
          config={CONFIG as never}
          data={initial as never}
          onChange={(d) => onBlocks(d.content as unknown as AnyBlock[])}
          headerPath=""
          overrides={{
            header: () => <></>,
            headerActions: () => <></>,
            componentItem: ({ name, children }) => <TapToAdd name={name}>{children}</TapToAdd>,
          }}
        >
          {phone ? <PhoneShell tab={tab} setTab={setTab} /> : <DesktopShell pages={pages} design={design} />}
        </Puck>
      </div>
      </AiCtx.Provider>
    </TabCtx.Provider>
  );
}
