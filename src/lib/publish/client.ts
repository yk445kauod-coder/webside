/** Browser helper: render + commit an approved submission through the /sudo/publish route handler. */
export async function publishViaRoute(submissionId: string): Promise<{ ok: boolean; error?: string; url?: string }> {
  try {
    const res = await fetch("/sudo/publish", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ submissionId }),
    });
    return (await res.json()) as { ok: boolean; error?: string; url?: string };
  } catch {
    return { ok: false, error: "Network error. Try again." };
  }
}
