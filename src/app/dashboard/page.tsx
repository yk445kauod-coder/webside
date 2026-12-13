import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Clock3,
  ExternalLink,
  Globe,
  LayoutGrid,
  Plus,
  Sparkles,
  Wand2,
} from "lucide-react";
import { getSessionUser } from "@/lib/auth";
import { getDashboardSites, type DashboardSite } from "@/lib/queries/dashboard";
import { Badge } from "@/components/ui/badge";
import { LinkButton } from "@/components/ui/button";
import { submissionStatus, isOpenStatus } from "@/lib/submission-status";
import { InstallPrompt } from "@/components/pwa/pwa";
import { coverFor } from "@/lib/cover";
import { formatDate } from "@/lib/utils";
import { getT } from "@/lib/lang";

type T = (s: string) => string;

export const metadata: Metadata = { title: "My sites" };

// Reads cookies to identify the signed-in user.

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ forbidden?: string }>;
}) {
  const { forbidden } = await searchParams;
  const t = await getT();
  const user = await getSessionUser();
  const sites: DashboardSite[] = user ? await getDashboardSites(user.id) : [];

  const live = sites.filter((s) => s.latestPublication).length;
  const inReview = sites.filter(
    (s) => s.latestSubmission && isOpenStatus(s.latestSubmission.status),
  ).length;

  return (
    <div>
      <InstallPrompt />
      {forbidden === "sudo" ? (
        <p role="alert" className="mb-6 rounded-2xl border border-line bg-warning-soft px-4 py-3 text-sm text-warning">
          {t("That area is for the WebSide owner. Your account doesn't have access to it.")}
        </p>
      ) : null}

      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="ws-eyebrow mb-2">{t("Your space")}</p>
          <h1 className="ws-h1">
            {t("My sites")}
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <LinkButton href="/dashboard/templates" size="lg" variant="secondary">
            <LayoutGrid className="h-5 w-5" aria-hidden="true" />
            {t("Templates")}
          </LinkButton>
          {sites.length > 0 ? (
            <LinkButton href="/dashboard/new" size="lg">
              <Plus className="h-5 w-5" aria-hidden="true" />
              {t("New site")}
            </LinkButton>
          ) : null}
        </div>
      </div>

      {sites.length > 0 ? (
        <dl className="mb-8 grid grid-cols-3 gap-3">
          <Stat icon={LayoutGrid} label={t("Sites")} value={sites.length} />
          <Stat icon={Clock3} label={t("In review")} value={inReview} />
          <Stat icon={Globe} label={t("Live")} value={live} />
        </dl>
      ) : null}

      <Link
        href="/dashboard/templates"
        className="mb-8 flex flex-wrap items-center gap-4 rounded-2xl p-5 text-white shadow-ws-sm transition hover:brightness-105"
        style={{ background: "var(--ws-grad)" }}
      >
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-white/20">
          <Wand2 className="h-6 w-6" aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-lg font-semibold">{t("Write my site with AI")}</span>
          <span className="block text-sm text-white/85">{t("Pick a template, tell the agent about your business, and it writes every page for you.")}</span>
        </span>
        <ArrowRight className="h-5 w-5 rtl:rotate-180" aria-hidden="true" />
      </Link>

      {sites.length === 0 ? <EmptyState t={t} ar={t.lang === "ar"} /> : <SiteGrid sites={sites} t={t} />}
    </div>
  );
}

function Stat({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof LayoutGrid;
  label: string;
  value: number;
}) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-4 shadow-ws-sm">
      <span className="grid h-10 w-10 place-items-center rounded-xl bg-copper-soft text-copper">
        <Icon className="h-5 w-5" aria-hidden="true" />
      </span>
      <div>
        <dd className="text-2xl font-semibold leading-none tracking-tight">{value}</dd>
        <dt className="mt-1 text-xs text-muted">{label}</dt>
      </div>
    </div>
  );
}

function SiteGrid({ sites, t }: { sites: DashboardSite[]; t: T }) {
  return (
    <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {sites.map(({ site, latestSubmission, latestPublication, pageCount }) => {
        const status = latestSubmission ? submissionStatus(latestSubmission.status) : null;
        const cover = coverFor(site.slug);
        return (
          <li key={site.id}>
            <Link
              href={`/dashboard/sites/${site.slug}`}
              className="ws-card-glow group flex h-full flex-col overflow-hidden"
            >
              <div
                className="relative h-32 overflow-hidden"
                style={{ background: cover.background }}
              >
                <div aria-hidden="true" className="ws-dots-ink absolute inset-0 opacity-40 mix-blend-overlay" />
                <span
                  aria-hidden="true"
                  className="absolute -bottom-6 -right-2 text-[7rem] font-black leading-none text-white/25 transition-transform duration-500 group-hover:-translate-y-1 group-hover:scale-110"
                >
                  {site.name.slice(0, 1).toUpperCase()}
                </span>
                <div className="absolute left-4 top-4">
                  <Badge tone={status?.tone ?? "neutral"} className="bg-white/90 shadow-sm backdrop-blur">
                    {status ? t(status.label) : t("Draft")}
                  </Badge>
                </div>
              </div>

              <div className="flex flex-1 flex-col p-5">
                <h2 className="ws-h2 truncate">{site.name}</h2>
                <p className="mt-0.5 truncate font-mono text-xs text-muted">/{site.slug}</p>

                <p className="mt-3 text-sm text-muted">
                  {pageCount} {t(pageCount === 1 ? "page" : "pages")} · {t("Saved")} {formatDate(site.updated_at)}
                </p>

                {latestPublication ? (
                  <p className="mt-2 flex items-center gap-1.5 truncate text-sm text-success">
                    <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span className="sr-only">{t("Live at")}</span>
                    <span className="truncate font-mono text-xs">
                      {latestPublication.url.replace(/^https?:\/\//, "")}
                    </span>
                  </p>
                ) : null}

                {latestSubmission?.status === "rejected" && latestSubmission.owner_notes ? (
                  <p className="mt-3 line-clamp-2 rounded-xl bg-danger-soft px-3 py-2 text-xs text-danger">
                    {t("Owner feedback:")} {latestSubmission.owner_notes}
                  </p>
                ) : null}

                <span className="min-h-4 flex-1" aria-hidden="true" />
                <div className="mt-4 flex items-center justify-between border-t border-line pt-4 text-sm font-semibold text-copper">
                  <span className="flex items-center gap-1.5">
                    {latestSubmission?.status === "approved" ? (
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    ) : null}
                    {t("Open editor")}
                  </span>
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                </div>
              </div>
            </Link>
          </li>
        );
      })}

      <li>
        <Link
          href="/dashboard/new"
          className="group flex h-full min-h-64 flex-col items-center justify-center gap-3 rounded-3xl border-2 border-dashed border-line bg-surface/60 p-6 text-center transition hover:border-copper hover:bg-copper-soft/60"
        >
          <span className="grid h-14 w-14 place-items-center rounded-2xl bg-copper-soft text-copper transition group-hover:scale-110 group-hover:bg-copper group-hover:text-white">
            <Plus className="h-7 w-7" aria-hidden="true" />
          </span>
          <span className="text-[15px] font-semibold">{t("Build a new site")}</span>
          <span className="max-w-[14rem] text-xs text-muted">{t("Answer a few questions. We do the rest.")}</span>
        </Link>
      </li>
    </ul>
  );
}

const JOURNEY = {
  ar: [
    { t: "اختار قالب", d: "شوف المعاينات واختار اللي يشبه شغلك." },
    { t: "احكيلنا عن شغلك", d: "اسم النشاط وبتعمل إيه، والوكيل بيكتب كل النصوص." },
    { t: "عدّل بإيدك", d: "اضغط على أي نص أو صورة، وضيف المنيو والصور." },
    { t: "اشترك وانشر", d: "اختار الباقة وحوّل، وموقعك يتنشر على رابط خاص بيك." },
  ],
  en: [
    { t: "Pick a template", d: "Browse the previews and choose the one that fits your business." },
    { t: "Tell us about your work", d: "Business name and what you do. The agent writes all the text." },
    { t: "Edit by hand", d: "Click any text or image, and add your menu and photos." },
    { t: "Subscribe and publish", d: "Choose a plan and pay; your site goes live on its own address." },
  ],
};

function EmptyState({ t, ar }: { t: T; ar: boolean }) {
  const steps = ar ? JOURNEY.ar : JOURNEY.en;
  return (
    <div className="relative overflow-hidden rounded-[2rem] border border-line bg-surface px-6 py-12 text-center shadow-ws-sm sm:py-16">
      <div aria-hidden="true" className="ws-dots-ink absolute inset-0 opacity-50" />
      <div aria-hidden="true" className="absolute -left-24 -top-24 h-72 w-72 rounded-full bg-copper/20 blur-3xl" />
      <div aria-hidden="true" className="absolute -bottom-24 -right-24 h-72 w-72 rounded-full bg-[#FD6B47]/20 blur-3xl" />

      <div className="relative">
        <div className="ws-float mx-auto mb-6 grid h-20 w-20 place-items-center rounded-3xl text-white shadow-lg" style={{ background: "var(--ws-grad)" }}>
          <Wand2 className="h-9 w-9" aria-hidden="true" />
        </div>
        <h2 className="ws-h1 text-balance">{t("Let's build your first site")}</h2>
        <p className="mx-auto mt-3 max-w-md text-[15px] leading-relaxed text-muted">
          {ar ? "أربع خطوات وموقعك يبقى أونلاين. أول خطوة بتاخد دقيقتين." : "Four steps and your site is online. The first one takes about two minutes."}
        </p>
        <ol className="mx-auto mt-8 grid max-w-4xl gap-3 text-start sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((s, i) => (
            <li key={s.t} className={"rounded-2xl border p-4 " + (i === 0 ? "border-[#FD6B47] bg-white shadow-ws-sm" : "border-line bg-white/70")}>
              <span className={"mb-2 grid h-7 w-7 place-items-center rounded-full text-sm font-bold " + (i === 0 ? "text-white" : "bg-canvas text-muted")} style={i === 0 ? { background: "var(--ws-grad)" } : undefined}>
                {i + 1}
              </span>
              <p className="font-semibold">{s.t}</p>
              <p className="mt-1 text-sm leading-relaxed text-muted">{s.d}</p>
            </li>
          ))}
        </ol>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <LinkButton href="/dashboard/templates" size="lg">
            <Sparkles className="h-5 w-5" aria-hidden="true" />
            {ar ? "اختار قالب" : "Choose a template"}
          </LinkButton>
          <LinkButton href="/dashboard/new" size="lg" variant="secondary">
            {t("Start the guided builder")}
          </LinkButton>
        </div>
      </div>
    </div>
  );
}
