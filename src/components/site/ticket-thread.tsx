import { formatDateTime } from "@/lib/utils";
import type { TicketMessage } from "@/lib/support-db";

/** The conversation on one ticket: customer messages on one side, the team's on the other. */
export function TicketThread({ messages }: { messages: TicketMessage[] }) {
  return (
    <ol className="space-y-3">
      {messages.map((m) => (
        <li key={m.id} className={`rounded-2xl border px-4 py-3 text-sm ${m.author === "team" ? "border-copper/30 bg-copper-soft/40" : "border-line bg-surface"}`}>
          <p className="mb-1 flex items-center justify-between gap-3 text-xs text-muted">
            <span className="font-medium text-ink">{m.author === "team" ? "فريق WebSide" : m.author_email || "العميل"}</span>
            <time dateTime={m.created_at}>{formatDateTime(m.created_at)}</time>
          </p>
          <p className="whitespace-pre-wrap break-words text-ink" dir="auto">{m.body}</p>
        </li>
      ))}
    </ol>
  );
}
