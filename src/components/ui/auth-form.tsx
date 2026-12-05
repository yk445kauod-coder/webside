"use client";

import { useT, LangSwitch } from "@/components/lang";
import { useActionState } from "react";
import Link from "next/link";
import { signIn, signUp, type AuthState } from "@/app/(auth)/actions";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Wordmark } from "@/components/wordmark";
import { Check } from "lucide-react";

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const action = mode === "login" ? signIn : signUp;
  const [state, formAction, pending] = useActionState<AuthState, FormData>(action, {});
  const isLogin = mode === "login";
  const t = useT();

  return (
    <main id="main" className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      {/* brand panel */}
      <aside className="ws-night relative isolate hidden overflow-hidden lg:flex lg:flex-col lg:justify-between lg:p-12">
        <div className="ws-aurora" aria-hidden="true">
          <i />
        </div>
        <div aria-hidden="true" className="ws-dots absolute inset-0" />
        <Link href="/" aria-label="WebSide home" className="relative z-10">
          <Wordmark variant="mono-white" className="text-[28px]" />
        </Link>
        <div className="relative z-10 max-w-md">
          <h2 className="ws-display text-balance !text-5xl text-white">
            {t("Build it by")} <span className="ws-gradient-text">{t("answering questions.")}</span>
          </h2>
          <ul className="mt-8 space-y-3 text-white/80">
            {["Guided, step by step", "Live preview as you go", "Free to start"].map((x) => (
              <li key={x} className="flex items-center gap-3">
                <span className="grid h-6 w-6 place-items-center rounded-full bg-white/15">
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                {t(x)}
              </li>
            ))}
          </ul>
        </div>
        <p className="relative z-10 text-sm text-white/50">{t("Your web. Your side.")}</p>
      </aside>

      {/* form */}
      <div className="relative flex flex-col items-center justify-center bg-canvas px-4 py-12 sm:px-6">
        <Link href="/" aria-label="WebSide home" className="mb-8 lg:hidden">
          <Wordmark className="text-[28px]" />
        </Link>
        <LangSwitch className="absolute end-4 top-4 border border-line bg-surface" />

      <div className="w-full max-w-sm rounded-3xl border border-line bg-surface p-6 shadow-ws sm:p-8">
        <h1 className="ws-h2 mb-1">{isLogin ? t("Welcome back") : t("Create your account")}</h1>
        <p className="mb-6 text-sm text-muted">
          {isLogin ? t("Sign in to get back to your sites.") : t("Start building your web, your side.")}
        </p>

        <form action={formAction} className="flex flex-col gap-4">
          {!isLogin ? (
            <Field
              label={t("Display name")}
              name="displayName"
              placeholder={t("You, your studio, your shop…")}
              autoComplete="name"
              maxLength={60}
            />
          ) : null}
          <Field
            label={t("Email")}
            name="email"
            type="email"
            placeholder="you@example.com"
            autoComplete="email"
            required
            autoFocus
          />
          <Field
            label={t("Password")}
            name="password"
            type="password"
            placeholder="••••••••"
            autoComplete={isLogin ? "current-password" : "new-password"}
            hint={isLogin ? undefined : t("At least 8 characters")}
            minLength={isLogin ? undefined : 8}
            required
          />

          {!isLogin ? (
            <label className="flex min-h-11 items-start gap-3 text-sm text-muted">
              <input type="checkbox" name="consent" required className="mt-1 size-5 shrink-0 accent-[var(--color-copper,#c2410c)]" />
              <span>
                {t("I agree to the")}{" "}
                <Link href="/terms" className="font-medium text-copper hover:underline" target="_blank">{t("Terms")}</Link> {t("and")}{" "}
                <Link href="/privacy" className="font-medium text-copper hover:underline" target="_blank">{t("Privacy Policy")}</Link>.
              </span>
            </label>
          ) : null}

          {state.error ? (
            <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">
              {state.error}
            </p>
          ) : null}
          {state.notice ? (
            <p role="status" className="rounded-lg bg-success-soft px-3 py-2 text-sm text-success">
              {state.notice}
            </p>
          ) : null}

          {isLogin ? (
            <Link href="/forgot-password" className="-mb-1 self-start py-2 text-sm text-copper hover:underline">
              {t("Forgot your password?")}
            </Link>
          ) : null}

          <Button type="submit" size="lg" loading={pending} className="mt-1">
            {isLogin ? t("Sign in") : t("Create account")}
          </Button>
        </form>
      </div>

      <p className="mt-6 text-sm text-muted">
        {isLogin ? (
          <>
            {t("New to WebSide?")}{" "}
            <Link href="/signup" className="font-medium text-copper hover:underline">
              {t("Create an account")}
            </Link>
          </>
        ) : (
          <>
            {t("Already have an account?")}{" "}
            <Link href="/login" className="font-medium text-copper hover:underline">
              {t("Sign in")}
            </Link>
          </>
        )}
      </p>
      </div>
    </main>
  );
}
