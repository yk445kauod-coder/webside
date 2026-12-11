import { LangSwitch } from "@/components/lang";
import { getT } from "@/lib/lang";
import Link from "next/link";
import { Wordmark } from "@/components/wordmark";
import { NavLink } from "@/components/site/nav-link";
import { SignOutButton } from "@/components/site/sign-out-button";

export async function DashboardNav({
  displayName,
  isSudo,
}: {
  displayName: string;
  isSudo?: boolean;
}) {
  const t = await getT();
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-white/70 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link href="/dashboard" aria-label="WebSide dashboard" className="shrink-0">
          <Wordmark compact />
        </Link>
        <nav aria-label="Main" className="flex min-w-0 items-center gap-0 sm:gap-1">
          <NavLink href="/dashboard">{t("My sites")}</NavLink>
          <NavLink href="/dashboard/billing">{t("Billing")}</NavLink>
          <NavLink href="/dashboard/support">{t("Support")}</NavLink>
          {isSudo ? <NavLink href="/sudo">SUDO</NavLink> : null}
          <span className="ms-1 hidden items-center gap-2 rounded-full border border-line bg-surface px-2.5 py-1 text-sm text-ink sm:flex">
            <span
              aria-hidden="true"
              className="grid h-6 w-6 place-items-center rounded-full text-[11px] font-bold text-white"
              style={{ background: "var(--ws-grad)" }}
            >
              {displayName.slice(0, 1).toUpperCase()}
            </span>
            <span className="max-w-[10rem] truncate">{displayName}</span>
          </span>
          <LangSwitch className="text-ink hover:bg-ink-soft" />
          <SignOutButton />
        </nav>
      </div>
    </header>
  );
}
