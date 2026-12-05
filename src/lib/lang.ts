import { cookies } from "next/headers";
import { DEFAULT_LANG, LANG_COOKIE, isLang, tr, type Lang } from "@/lib/i18n";

export async function getLang(): Promise<Lang> {
  try {
    const v = (await cookies()).get(LANG_COOKIE)?.value;
    return isLang(v) ? v : DEFAULT_LANG;
  } catch {
    return DEFAULT_LANG;
  }
}

/** Server components: `const t = await getT(); t("Sign in")`. */
export async function getT() {
  const lang = await getLang();
  return Object.assign((s: string) => tr(lang, s), { lang });
}
