"use client";

import { getTemplateBlock, renderTemplate } from "@/lib/template-site";
import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowRight, Check, Download, Eye, FileCode2, FolderArchive, History, Layers, Loader2, Mail, MoreHorizontal, Plug, Receipt, Send } from "lucide-react";
import { PreviewCanvas } from "@/components/preview/preview-canvas";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Wordmark } from "@/components/wordmark";
import { submissionStatus } from "@/lib/submission-status";
import { cn, formatDateTime } from "@/lib/utils";
import type { PageDraft } from "@/lib/types/blocks";
import type { RevisionRow, SiteRow, SubmissionRow } from "@/lib/types/database";
import type { SaveState } from "./use-autosave";

/* ------------------------------------------------------------------ */
/* Top bar + status strip                                               */
/* ------------------------------------------------------------------ */

const tbBtn =
  "inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-line bg-surface px-3 text-sm font-semibold text-ink transition-colors hover:bg-ink-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange";
const menuItem =
  "flex w-full items-center gap-3 rounded-lg px-3 py-3 text-start text-sm font-medium text-ink hover:bg-ink-soft";

function Menu({ label, icon, children, className }: { label: string; icon: ReactNode; children: ReactNode; className?: string }) {
  return (
    <details className={cn("group relative", className)}>
      <summary aria-label={label} title={label} className={cn(tbBtn, "cursor-pointer list-none [&::-webkit-details-marker]:hidden")}>
        {icon}
      </summary>
      <div
        className="absolute end-0 top-12 z-50 w-64 rounded-2xl border border-line bg-surface p-1.5 shadow-ws"
        onClick={(e) => (e.currentTarget.parentElement as HTMLDetailsElement).removeAttribute("open")}
      >
        {children}
      </div>
    </details>
  );
}

/** Downloads the export through fetch so a refusal (not signed in, plan not paid, empty site) shows its message instead of being saved as a text file. */
function ExportItem({ slug, format, label, icon }: { slug: string; format: "html" | "zip"; label: string; icon: ReactNode }) {
  const [state, setState] = useState<"idle" | "busy" | "done" | "error">("idle");
  const [msg, setMsg] = useState("");
  async function run() {
    if (state === "busy") return;
    setState("busy");
    setMsg("");
    try {
      const r = await fetch(`/api/sites/${slug}/export?format=${format}`, { credentials: "same-origin" });
      const type = r.headers.get("content-type") ?? "";
      if (!r.ok || !type.includes(format === "zip" ? "application/zip" : "text/html")) {
        const t = r.ok ? "" : (await r.text()).slice(0, 200);
        throw new Error(t || "التصدير فشل. جرّب تاني.");
      }
      const url = URL.createObjectURL(await r.blob());
      const a = document.createElement("a");
      a.href = url;
      a.download = `${slug}.${format}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      setState("done");
      setTimeout(() => setState("idle"), 2500);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "التصدير فشل.");
      setState("error");
    }
  }
  return (
    <>
      <button type="button" className={menuItem} onClick={run} disabled={state === "busy"}>
        {state === "busy" ? <Loader2 className="size-4 animate-spin" aria-hidden /> : state === "done" ? <Check className="size-4 text-green-600" aria-hidden /> : icon}
        {state === "busy" ? "جاري التجهيز..." : state === "done" ? "تم التنزيل" : label}
      </button>
      {state === "error" ? <p role="alert" className="px-3 pb-2 text-xs text-red-600">{msg}</p> : null}
    </>
  );
}

export function EditorTopBar({
  site,
  saveState,
  saveError,
  onRetrySave,
  onToggleRail,
  onPreview,
  onRevision,
  onSubmit,
  revisionCount,
  isOpenSubmission,
}: {
  site: SiteRow;
  saveState: SaveState;
  saveError: string | null;
  onRetrySave: () => void;
  onToggleRail: () => void;
  onPreview: () => void;
  onRevision: () => void;
  onSubmit: () => void;
  revisionCount: number;
  isOpenSubmission: boolean;
}) {
  const base = `/dashboard/sites/${site.slug}`;
  const exportLinks = (
    <>
      <ExportItem slug={site.slug} format="html" label="ملف HTML واحد" icon={<FileCode2 className="size-4 text-muted" aria-hidden />} />
      <ExportItem slug={site.slug} format="zip" label="مجلد ZIP: HTML + CSS + JS" icon={<FolderArchive className="size-4 text-muted" aria-hidden />} />
    </>
  );
  return (
    <header className="flex h-14 shrink-0 items-center gap-2 border-b border-line bg-surface px-2 sm:px-4">
      <button type="button" onClick={onToggleRail} aria-label="الصفحات والتصميم" title="الصفحات والتصميم" className={cn(tbBtn, "w-10 px-0 lg:hidden")}>
        <Layers className="size-5" aria-hidden />
      </button>
      <Link href="/dashboard" aria-label="الرجوع للوحة التحكم" title="الرجوع للوحة التحكم" className={cn(tbBtn, "w-10 shrink-0 px-0")}>
        <ArrowRight className="size-5 ltr:rotate-180" aria-hidden />
      </Link>
      <div className="min-w-0 flex-1 px-1">
        <p className="truncate text-sm font-bold leading-tight text-ink">{site.name}</p>
        <SaveIndicator state={saveState} error={saveError} onRetry={onRetrySave} />
      </div>

      <div className="hidden items-center gap-1.5 md:flex">
        <Link href={`${base}/orders`} aria-label="الطلبات" title="الطلبات" className={cn(tbBtn, "w-10 px-0")}>
          <Receipt className="size-[18px]" aria-hidden />
        </Link>
        <Link href={`${base}/messages`} aria-label="الرسائل" title="الرسائل" className={cn(tbBtn, "w-10 px-0")}>
          <Mail className="size-[18px]" aria-hidden />
        </Link>
        <Link href={`${base}/integrations`} aria-label="التكاملات" title="التكاملات (باكند ومفاتيح)" className={cn(tbBtn, "w-10 px-0")}>
          <Plug className="size-[18px]" aria-hidden />
        </Link>
        <Menu label="تصدير الموقع" icon={<Download className="size-[18px]" aria-hidden />}>{exportLinks}</Menu>
        <button type="button" onClick={onRevision} aria-label="النسخ المحفوظة" title="النسخ المحفوظة" className={cn(tbBtn, "px-2.5")}>
          <History className="size-[18px]" aria-hidden />
          <span className="rounded-md bg-ink-soft px-1.5 text-[11px] font-bold tabular-nums">{revisionCount}</span>
        </button>
      </div>

      <button type="button" onClick={onPreview} aria-label="معاينة" title="معاينة" className={cn(tbBtn, "w-10 px-0 sm:w-auto sm:px-3")}>
        <Eye className="size-[18px]" aria-hidden />
        <span className="hidden sm:inline">معاينة</span>
      </button>

      <Menu label="المزيد" icon={<MoreHorizontal className="size-5" aria-hidden />} className="md:hidden">
        <Link className={menuItem} href={`${base}/orders`}><Receipt className="size-4 text-muted" aria-hidden /> الطلبات</Link>
        <Link className={menuItem} href={`${base}/messages`}><Mail className="size-4 text-muted" aria-hidden /> الرسائل</Link>
        <Link className={menuItem} href={`${base}/integrations`}><Plug className="size-4 text-muted" aria-hidden /> التكاملات</Link>
        <button type="button" className={menuItem} onClick={onRevision}><History className="size-4 text-muted" aria-hidden /> النسخ المحفوظة ({revisionCount})</button>
        {exportLinks}
      </Menu>

      <button
        type="button"
        onClick={onSubmit}
        disabled={isOpenSubmission}
        className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-orange px-4 text-sm font-bold text-white shadow-sm transition hover:brightness-95 disabled:opacity-60"
      >
        <Send className="size-4 rtl:-scale-x-100" aria-hidden />
        {isOpenSubmission ? "قيد المراجعة" : "نشر"}
      </button>
    </header>
  );
}

function SaveIndicator({
  state,
  error,
  onRetry,
}: {
  state: SaveState;
  error: string | null;
  onRetry: () => void;
}) {
  return (
    <span role="status" aria-live="polite" className="flex items-center gap-1 text-[11px] leading-tight text-muted">
      {state === "saving" ? (
        <>
          <Loader2 className="size-3 animate-spin" aria-hidden /> جاري الحفظ…
        </>
      ) : null}
      {state === "saved" ? (
        <>
          <Check className="size-3 text-success" aria-hidden /> تم الحفظ
        </>
      ) : null}
      {state === "error" ? (
        <span title={error ?? undefined} className="flex items-center gap-1 text-danger">
          <AlertTriangle className="size-3" aria-hidden /> مش محفوظ ·
          <button type="button" onClick={onRetry} className="font-semibold underline">
            حاول تاني
          </button>
        </span>
      ) : null}
    </span>
  );
}

export function StatusStrip({
  submission,
  liveUrl,
}: {
  submission: SubmissionRow | null;
  liveUrl: string | null;
}) {
  const meta = submission ? submissionStatus(submission.status) : null;
  return (
    <div className="flex shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-line bg-canvas px-4 py-2 text-xs">
      <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
        {meta ? (
          <span className="flex items-center gap-1.5 text-ink">
            <span aria-hidden="true" className={cn("h-1.5 w-1.5 rounded-full", meta.dot)} />
            <span className="font-medium">
              Status: {meta.label}
              {submission?.reviewed_at ? ` · ${formatDateTime(submission.reviewed_at)}` : ""}
            </span>
          </span>
        ) : null}
        {submission?.owner_notes ? (
          <span className="min-w-0 max-w-full truncate text-muted">
            Owner note: “{submission.owner_notes}”
          </span>
        ) : null}
      </div>
      {liveUrl ? (
        <a
          href={liveUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-1.5 text-success hover:underline"
        >
          <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1.5 1.5" />
            <path d="M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1.5-1.5" />
          </svg>
          <span className="max-w-[220px] truncate font-mono">
            {liveUrl.replace(/^https?:\/\//, "")}
          </span>
          <span className="sr-only">(opens in a new tab)</span>
        </a>
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Left rail                                                            */
/* ------------------------------------------------------------------ */

export function RailTabs({
  value,
  onChange,
}: {
  value: "pages" | "blocks" | "design";
  onChange: (v: "pages" | "blocks" | "design") => void;
}) {
  return (
    <div className="border-b border-line px-3 pb-2 pt-3">
      <div role="tablist" aria-label="لوحات المحرر" className="flex gap-1 rounded-lg bg-ink-soft p-0.5">
        {(["pages", "design"] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            role="tab"
            aria-selected={value === tab}
            onClick={() => onChange(tab)}
            className={cn(
              "flex-1 rounded-md px-2 py-2 text-sm font-medium capitalize transition-colors",
              value === tab ? "bg-surface text-ink shadow-ws-sm" : "text-muted hover:text-ink",
            )}
          >
            {tab === "pages" ? "الصفحات" : "التصميم"}
          </button>
        ))}
      </div>
    </div>
  );
}

export function PageList({
  tabs,
  activeKey,
  onSelect,
  onAdd,
  onDelete,
}: {
  tabs: PageDraft[];
  activeKey: string;
  onSelect: (key: string) => void;
  onAdd: (title: string) => Promise<string | null>;
  onDelete: (key: string) => void;
}) {
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function add() {
    if (!title.trim() || busy) return;
    setBusy(true);
    setError(null);
    const err = await onAdd(title);
    setBusy(false);
    if (err) {
      setError(err);
      return;
    }
    setAdding(false);
    setTitle("");
  }

  return (
    <div className="p-2">
      <p className="px-2 pb-2 pt-1 text-[11px] font-medium uppercase tracking-wider text-muted">
        {tabs.length === 1 ? "صفحة واحدة" : `${tabs.length} صفحات`}
      </p>
      <ul className="flex flex-col gap-1">
        {tabs.map((t) => {
          const active = t.key === activeKey;
          return (
            <li key={t.key} className="group relative">
              <button
                type="button"
                onClick={() => onSelect(t.key)}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex w-full flex-col rounded-lg px-2.5 py-2 pr-8 text-left text-sm transition-colors",
                  active ? "bg-copper-soft text-copper" : "text-ink hover:bg-ink-soft",
                )}
              >
                <span className="truncate font-medium">{t.title || "بدون عنوان"}</span>
                <span className="truncate font-mono text-[11px] text-muted">{t.path}</span>
              </button>
              {t.path !== "/" ? (
                <button
                  type="button"
                  onClick={() => onDelete(t.key)}
                  aria-label={`حذف صفحة ${t.title}`}
                  className="absolute right-1.5 top-1/2 grid h-6 w-6 -translate-y-1/2 place-items-center rounded-md text-muted opacity-0 hover:bg-danger-soft hover:text-danger focus-visible:opacity-100 group-hover:opacity-100"
                >
                  <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                    <path d="M18 6 6 18M6 6l12 12" />
                  </svg>
                </button>
              ) : null}
            </li>
          );
        })}
      </ul>

      {adding ? (
        <div className="mt-2 flex flex-col gap-2 rounded-lg border border-line bg-white p-2.5">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") void add();
              if (e.key === "Escape") setAdding(false);
            }}
            placeholder="اسم الصفحة"
            aria-label="اسم الصفحة"
            maxLength={60}
            autoFocus
            className="rounded-md border border-line px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-copper/25"
          />
          {error ? (
            <p role="alert" className="text-xs text-danger">
              {error}
            </p>
          ) : null}
          <div className="flex gap-1.5">
            <Button size="sm" className="flex-1" onClick={() => void add()} loading={busy} disabled={!title.trim()}>
              إضافة صفحة
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setAdding(false)}>
              إلغاء
            </Button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setAdding(true)}
          className="mt-2 flex w-full items-center gap-1.5 rounded-lg border border-dashed border-line px-2.5 py-2 text-sm text-muted hover:border-copper/50 hover:text-copper"
        >
          <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M12 5v14M5 12h14" />
          </svg>
          إضافة صفحة
        </button>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Canvas toolbar                                                       */
/* ------------------------------------------------------------------ */

export function CanvasToolbar({
  blockCount,
  selectedIndex,
  onMove,
  onDuplicate,
  onDelete,
}: {
  blockCount: number;
  /** Index of the selected block, or -1 when nothing is selected. */
  selectedIndex: number;
  onMove: (dir: -1 | 1) => void;
  onDuplicate: () => void;
  onDelete: () => void;
}) {
  const selected = selectedIndex >= 0;
  return (
    <div className="flex h-11 shrink-0 items-center justify-between gap-2 border-b border-line bg-surface px-3 sm:px-4">
      <div className="flex items-center gap-1" role="toolbar" aria-label="Block actions">
        <IconBtn title="Move up" disabled={!selected || selectedIndex === 0} onClick={() => onMove(-1)}>
          <path d="M12 19V5M5 12l7-7 7 7" />
        </IconBtn>
        <IconBtn title="Move down" disabled={!selected || selectedIndex === blockCount - 1} onClick={() => onMove(1)}>
          <path d="M12 5v14M5 12l7 7 7-7" />
        </IconBtn>
        <IconBtn title="Duplicate block" disabled={!selected} onClick={onDuplicate}>
          <path d="M8 8h12v12H8zM4 16V4h12" />
        </IconBtn>
        <IconBtn title="Delete block" disabled={!selected} danger onClick={onDelete}>
          <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
        </IconBtn>
      </div>
      <p className="text-xs text-muted">
        {blockCount} block{blockCount === 1 ? "" : "s"}
        <span className="hidden sm:inline"> · Click a block to edit</span>
      </p>
    </div>
  );
}

function IconBtn({
  title,
  onClick,
  disabled,
  danger,
  children,
}: {
  title: string;
  onClick: () => void;
  disabled?: boolean;
  danger?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "grid h-11 w-11 place-items-center rounded-lg text-muted sm:h-8 sm:w-8 transition-colors disabled:pointer-events-none disabled:opacity-35",
        danger ? "hover:bg-danger-soft hover:text-danger" : "hover:bg-ink-soft hover:text-ink",
      )}
    >
      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        {children}
      </svg>
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Dialog bodies                                                        */
/* ------------------------------------------------------------------ */

export function VersionList({
  revisions,
}: {
  revisions: RevisionRow[];
}) {
  return (
    <div className="ws-scroll max-h-48 overflow-y-auto rounded-lg border border-line">
      {revisions.length === 0 ? (
        <p className="p-3 text-sm text-muted">No versions yet.</p>
      ) : (
        <ul>
          {revisions.map((r, i) => (
            <li
              key={r.id}
              className="flex items-center justify-between border-b border-line px-3 py-2 last:border-b-0"
            >
              <div>
                <p className="text-sm font-medium text-ink">
                  Version {r.number}
                  {i === 0 ? (
                    <Badge tone="copper" className="ml-2">
                      latest
                    </Badge>
                  ) : null}
                </p>
                <p className="text-xs text-muted">{formatDateTime(r.created_at)}</p>
              </div>
              <span className="font-mono text-[10px] text-muted" title={r.content_hash}>
                {r.content_hash.slice(0, 8)}…
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function FullPreviewModal({
  site,
  tabs,
  onClose,
}: {
  site: SiteRow;
  tabs: PageDraft[];
  onClose: () => void;
}) {
  const [pageKey, setPageKey] = useState(tabs[0]?.key ?? "");
  const page = tabs.find((t) => t.key === pageKey) ?? tabs[0];
  const tpl = getTemplateBlock(page?.blocks);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-canvas" role="dialog" aria-modal="true" aria-label={`Preview of ${site.name}`}>
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-line bg-surface px-3 py-2 sm:px-4">
        <div className="flex items-center gap-3">
          <Wordmark compact />
          <span className="hidden text-sm text-muted sm:inline">معاينة — {site.name}</span>
        </div>
        <div className="order-3 flex w-full gap-1 overflow-x-auto sm:order-none sm:w-auto" role="tablist" aria-label="الصفحات">
          {tabs.map((t) => (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={t.key === page?.key}
              onClick={() => setPageKey(t.key)}
              className={cn(
                "shrink-0 rounded-lg px-3 py-1.5 text-sm font-medium",
                t.key === page?.key
                  ? "bg-copper-soft text-copper"
                  : "text-muted hover:bg-ink-soft hover:text-ink",
              )}
            >
              {t.title}
            </button>
          ))}
        </div>
        <Button size="sm" variant="outline" onClick={onClose}>
          Close (Esc)
        </Button>
      </div>
      <div className="ws-scroll flex-1 overflow-y-auto bg-canvas p-3 sm:p-6">
        <div className="mx-auto max-w-4xl">
          {tpl ? (
            <iframe
              title={`${site.name} preview`}
              srcDoc={renderTemplate(tpl.props.templateKey, { ...tpl.props, siteName: site.name })}
              sandbox="allow-scripts"
              className="h-[78vh] w-full rounded-xl border border-line bg-white"
            />
          ) : (
            <PreviewCanvas
              blocks={page?.blocks ?? []}
              title={`${site.name} — ${page?.title ?? ""}`}
              framed
            />
          )}
        </div>
      </div>
    </div>
  );
}
