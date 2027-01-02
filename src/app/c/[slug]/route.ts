import { getDb } from "@/lib/db/runtime";
import { publishedHtml, siteBySlug } from "@/lib/studio-site";

// Customer code. The CSP sandbox gives it an opaque origin, so it can never use a visitor's or owner's session.
export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const site = await siteBySlug(await getDb(), (await params).slug);
  if (!site) return new Response("Not found", { status: 404 });
  return new Response(publishedHtml(site, new URL(req.url).origin), {
    headers: {
      "content-type": "text/html; charset=utf-8",
      "content-security-policy": "sandbox allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox allow-modals",
      "cache-control": "no-store",
    },
  });
}
