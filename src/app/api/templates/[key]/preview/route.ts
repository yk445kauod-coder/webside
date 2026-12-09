import { isTemplateKey, renderTemplate } from "@/lib/template-site";

/** Static preview of a ready-made template (used by the gallery for Business templates). */
export async function GET(req: Request, { params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  if (!isTemplateKey(key)) return new Response("Not found", { status: 404 });
  const dir = new URL(req.url).searchParams.get("dir") === "rtl" ? "rtl" : "ltr";
  return new Response(renderTemplate(key, { dir, siteName: "WebSide" } as never), {
    headers: { "content-type": "text/html; charset=utf-8", "cache-control": "public, max-age=300" },
  });
}
