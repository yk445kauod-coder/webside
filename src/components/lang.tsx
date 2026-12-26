"use client";

import { createContext, useContext } from "react";
import { DEFAULT_LANG, LANG_COOKIE, tr, type Lang } from "@/lib/i18n";

const Ctx = createContext<Lang>(DEFAULT_LANG);

export function LangProvider({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  return <Ctx.Provider value={lang}>{children}</Ctx.Provider>;
}

export const useLang = () => useContext(Ctx);

/** Client components: `const t = useT(); t("Sign in")`. */
export function useT() {
  const lang = useContext(Ctx);
  return (s: string) => tr(lang, s);
}

export function LangSwitch({ className = "" }: { className?: string }) {
  const lang = useLang();
  const next: Lang = lang === "ar" ? "en" : "ar";
  return (
    <button
      type="button"
      aria-label={lang === "ar" ? "Switch to English" : "التبديل إلى العربية"}
      className={`inline-flex min-h-11 shrink-0 items-center whitespace-nowrap rounded-xl px-2 text-sm font-semibold sm:px-3 ${className}`}
      onClick={() => {
        try {
          document.cookie = `${LANG_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
        } catch {}
        window.location.reload();
      }}
    >
      {next === "ar" ? "العربية" : "English"}
    </button>
  );
}
