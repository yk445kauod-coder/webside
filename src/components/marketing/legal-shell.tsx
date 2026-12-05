import { getT } from "@/lib/lang";
import { LangSwitch } from "@/components/lang";
import Link from "next/link";
import { Wordmark } from "@/components/wordmark";

export async function SiteFooterLinks() {
  const t = await getT();
  return (
    <nav aria-label="Legal" className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-muted">
      <Link href="/pricing" className="py-2 hover:text-ink">{t("Pricing")}</Link>
      <Link href="/terms" className="py-2 hover:text-ink">{t("Terms")}</Link>
      <Link href="/privacy" className="py-2 hover:text-ink">{t("Privacy")}</Link>
    </nav>
  );
}

export async function PageShell({ title, intro, children, wide }: { title: string; intro?: string; children: React.ReactNode; wide?: boolean }) {
  const t = await getT();
  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" aria-label="WebSide home">
            <Wordmark variant="mono-ink" compact />
          </Link>
          <div className="flex items-center gap-1"><LangSwitch className="text-ink" /><Link href="/signup" className="ws-btn-grad inline-flex h-10 items-center rounded-xl px-4 text-sm font-semibold">{t("Start free")}</Link></div>
        </div>
      </header>
      <main className={`mx-auto w-full px-4 py-14 sm:px-6 ${wide ? "max-w-6xl" : "max-w-3xl"}`}>
        <h1 className="ws-h1">{title}</h1>
        {intro ? <p className="mt-3 text-muted">{intro}</p> : null}
        <div className="mt-8">{children}</div>
      </main>
      <footer className="mt-auto border-t border-line bg-surface">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-3 sm:px-6">
          <Wordmark variant="mono-ink" compact />
          <SiteFooterLinks />
        </div>
      </footer>
    </div>
  );
}

export function LegalSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mb-8">
      <h2 className="ws-h2 mb-2">{title}</h2>
      <div className="space-y-2 leading-8 text-muted">{children}</div>
    </section>
  );
}
