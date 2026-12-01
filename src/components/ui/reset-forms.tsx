"use client";

import { useActionState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { requestReset, resetPassword, type ResetState } from "@/app/(auth)/reset-actions";

const input = "min-h-11 w-full rounded-xl border border-line bg-surface px-3 text-base";

function Msg({ s }: { s: ResetState }) {
  return (
    <>
      {s.error ? <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">{s.error}</p> : null}
      {s.notice ? <p role="status" className="rounded-lg bg-success-soft px-3 py-2 text-sm text-success">{s.notice}</p> : null}
    </>
  );
}

export function ForgotForm() {
  const [s, act, pending] = useActionState(requestReset, {} as ResetState);
  return (
    <form action={act} className="flex flex-col gap-4" dir="rtl">
      <h1 className="ws-h1">نسيت كلمة السر</h1>
      <p className="text-sm text-muted">اكتب إيميلك وفريقنا هيبعتلك لينك لتغيير كلمة السر.</p>
      <input name="email" type="email" required autoComplete="email" dir="ltr" placeholder="you@example.com" aria-label="Email" className={input} />
      <Msg s={s} />
      <Button type="submit" size="lg" loading={pending}>ابعت الطلب</Button>
      <Link href="/login" className="text-sm text-copper hover:underline">رجوع لتسجيل الدخول</Link>
    </form>
  );
}

export function ResetForm({ token }: { token: string }) {
  const [s, act, pending] = useActionState(resetPassword, {} as ResetState);
  return (
    <form action={act} className="flex flex-col gap-4" dir="rtl">
      <h1 className="ws-h1">كلمة سر جديدة</h1>
      <input type="hidden" name="token" value={token} />
      <input name="password" type="password" required minLength={8} maxLength={128} autoComplete="new-password" aria-label="New password" placeholder="8 حروف على الأقل" className={input} />
      <Msg s={s} />
      {s.notice ? <Link href="/login" className="text-sm font-medium text-copper hover:underline">تسجيل الدخول</Link> : <Button type="submit" size="lg" loading={pending}>غيّر كلمة السر</Button>}
    </form>
  );
}
