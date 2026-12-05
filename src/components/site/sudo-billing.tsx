"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { publishViaRoute } from "@/lib/publish/client";
import { reviewSubscription, setBillingEnforced } from "@/app/sudo/billing/actions";

export function ReviewButtons({ id }: { id: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [note, setNote] = useState("");
  async function go(d: "approve" | "reject") {
    setBusy(d);
    setErr(null);
    const r = await reviewSubscription(id, d, note);
    if (r.ok && r.submissionId) {
      const p = await publishViaRoute(r.submissionId);
      if (!p.ok) setErr(`الدفع اتأكد، بس النشر التلقائي فشل: ${p.error ?? "خطأ"}. افتح الطلب واضغط Publish.`);
    }
    setBusy(null);
    if (r.ok) router.refresh();
    else setErr(r.error ?? "Failed.");
  }
  return (
    <div className="flex flex-wrap items-center gap-2">
      <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} placeholder="Note (optional)" aria-label="Note" className="h-9 min-w-0 flex-1 rounded-xl border border-line px-3 text-sm" />
      <Button size="sm" variant="success" loading={busy === "approve"} disabled={busy !== null} onClick={() => go("approve")}>
        Approve
      </Button>
      <Button size="sm" variant="danger" loading={busy === "reject"} disabled={busy !== null} onClick={() => go("reject")}>
        Reject
      </Button>
      {err ? <p role="alert" className="w-full text-sm text-danger">{err}</p> : null}
    </div>
  );
}

export function EnforceToggle({ on }: { on: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-surface p-4">
      <div className="min-w-0 flex-1">
        <p className="font-medium">Require a subscription to publish</p>
        <p className="text-sm text-muted">{on ? "ON: sites without an active subscription cannot be submitted." : "OFF: publishing is free (test phase)."}</p>
      </div>
      <Button
        variant={on ? "outline" : "primary"}
        loading={busy}
        onClick={async () => {
          setBusy(true);
          setErr(null);
          const r = await setBillingEnforced(!on);
          setBusy(false);
          if (r.ok) router.refresh();
          else setErr(r.error ?? "Failed.");
        }}
      >
        {on ? "Turn off" : "Turn on"}
      </Button>
      {err ? <p role="alert" className="w-full text-sm text-danger">{err}</p> : null}
    </div>
  );
}
