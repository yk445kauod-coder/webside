"use client";

import { useT } from "@/components/lang";
import { useState } from "react";
import { LogOut } from "lucide-react";
import { cn } from "@/lib/utils";

export function SignOutButton({ tone = "light" }: { tone?: "light" | "dark" }) {
  const [busy, setBusy] = useState(false);
  const t = useT();

  async function handleSignOut() {
    setBusy(true);
    // Only leave once the server confirmed the session is gone; retry once, otherwise say so.
    let ok = false;
    for (let i = 0; i < 2 && !ok; i++) {
      try {
        const r = await fetch("/api/auth/signout", { method: "POST", cache: "no-store" });
        ok = r.ok;
      } catch {
        ok = false;
      }
    }
    if (!ok) {
      setBusy(false);
      alert(t("Could not sign out. Please try again."));
      return;
    }
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- full reload so the cleared cookie is honoured
    window.location.assign("/");
  }

  return (
    <button
      type="button"
      onClick={handleSignOut}
      disabled={busy}
      className={cn(
        "grid min-h-11 min-w-11 place-items-center rounded-lg px-2 py-1.5 sm:min-h-9 sm:min-w-9 text-sm font-medium transition-colors disabled:opacity-60 sm:px-3",
        tone === "light"
          ? "text-muted hover:bg-ink-soft hover:text-ink"
          : "text-white/70 hover:bg-white/10 hover:text-white",
      )}
    >
      <LogOut className="size-[18px] sm:hidden" aria-hidden />
      <span className="sr-only sm:not-sr-only">{busy ? t("Signing out…") : t("Sign out")}</span>
    </button>
  );
}
