// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => undefined }) }));

const dir = mkdtempSync(join(tmpdir(), "ws-e2e-"));
process.env.WS_SQLITE_PATH = join(dir, "t.db");
process.env.WS_SECRET_KEY = "e2e-secret-key-0123456789";

const ctx = (slug: string, collection?: string) => ({ params: Promise.resolve({ slug, collection }) }) as never;
const post = (body: unknown) => new Request("http://x/api", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });

describe("dynamic plan, end to end (D1 backend + AI proxy)", () => {
  let db: Awaited<ReturnType<typeof import("@/lib/db/runtime").getDb>>;
  const first = <T,>(a: T[]): T => a[0] as T;
  beforeAll(async () => {
    db = await (await import("@/lib/db/runtime")).getDb();
    await db.run("INSERT INTO users (id,email,password_hash) VALUES ('u1','o@x.com','x')");
    await db.run("INSERT INTO sites (id,owner_id,name,slug,plan) VALUES ('dyn','u1','Dyn','dyn-site','dynamic')");
    await db.run("INSERT INTO sites (id,owner_id,name,slug,plan) VALUES ('men','u1','Men','menu-site','menu')");
  });
  afterAll(() => vi.restoreAllMocks());

  it("saving a page with a DataForm/DataList turns the backend on by itself", async () => {
    const { syncCollections } = await import("@/lib/data-blocks");
    const page = [{ type: "DataForm", props: { id: "a", collection: "bookings" } }, { type: "DataList", props: { id: "b", collection: "reviews" } }];
    await syncCollections(db, "dyn", page);
    await syncCollections(db, "men", page);
    expect(first(await db.all("SELECT config FROM site_integrations WHERE site_id='dyn' AND provider='d1'")).config).toContain("bookings,reviews");
    expect(await db.all("SELECT 1 FROM site_integrations WHERE site_id='men'")).toHaveLength(0);
  });

  it("a visitor can submit and the owner data is stored; unknown collections and other plans are refused", async () => {
    const m = await import("@/app/api/sites/[slug]/data/[collection]/route");
    const POST = async (...a: Parameters<typeof m.POST>) => (await m.POST(...a)) as Response;
    const GET = async (...a: Parameters<typeof m.GET>) => (await m.GET(...a)) as Response;
    const ok = await POST(post({ name: "Sara", phone: "010", evil: { a: 1 } }), ctx("dyn-site", "bookings"));
    expect(ok.status).toBe(200);
    const row = first(await db.all("SELECT data FROM site_records WHERE site_id='dyn' AND collection='bookings'"));
    expect(JSON.parse(String(row.data))).toEqual({ name: "Sara", phone: "010" });
    expect((await POST(post({ a: "b" }), ctx("dyn-site", "other"))).status).toBe(404);
    expect((await POST(post({ a: "b" }), ctx("menu-site", "bookings"))).status).toBe(404);
    // bookings is write-only to the public; reviews (a DataList) is readable
    expect((await GET(new Request("http://x"), ctx("dyn-site", "bookings"))).status).toBe(200);
    await POST(post({ text: "great" }), ctx("dyn-site", "reviews"));
    const list = await (await GET(new Request("http://x"), ctx("dyn-site", "reviews"))).json();
    expect(list.records[0].text).toBe("great");
  });

  it("the published page gets the binder script and never any secret", async () => {
    const { putSecret } = await import("@/lib/secrets");
    await putSecret(db, "dyn", "ai", JSON.stringify({ url: "https://gw.example/v1", token: "TOP-SECRET-TOKEN" }));
    await db.run("INSERT INTO site_integrations (site_id,provider,config,enabled) VALUES ('dyn','ai','{\"model\":\"m\"}',1)");
    const { integrationScriptFor } = await import("@/lib/site-integrations");
    const s = await integrationScriptFor(db, "dyn", "dyn-site", "https://web-side.pages.dev");
    expect(s).toContain("data-ws-collection");
    expect(s).toContain("W.ai=");
    expect(s).not.toContain("TOP-SECRET-TOKEN");
    expect(s).not.toContain("gw.example");
    expect(await integrationScriptFor(db, "men", "menu-site", "https://o")).toBe("");
  });

  it("AI proxy calls the gateway with the stored token, hides it from the visitor, and rate-limits", async () => {
    const seen: { url: string; auth: string }[] = [];
    vi.stubGlobal("fetch", async (u: string, init: RequestInit) => {
      seen.push({ url: String(u), auth: String((init.headers as Record<string, string>).authorization) });
      return new Response(JSON.stringify({ choices: [{ message: { content: "hello visitor" } }] }), { status: 200 });
    });
    const { POST } = await import("@/app/api/sites/[slug]/ai/route");
    const r = await POST(post({ prompt: "hi" }), ctx("dyn-site"));
    const body = await r.text();
    expect(r.status).toBe(200);
    expect(JSON.parse(body).text).toBe("hello visitor");
    expect(body).not.toContain("TOP-SECRET-TOKEN");
    expect(seen[0]).toEqual({ url: "https://gw.example/v1/chat/completions", auth: "Bearer TOP-SECRET-TOKEN" });
    expect((await POST(post({ prompt: "" }), ctx("dyn-site"))).status).toBe(400);
    expect((await POST(post({ prompt: "x" }), ctx("menu-site"))).status).toBe(404);
    for (let i = 0; i < 70; i++) await POST(post({ prompt: "x" }), ctx("dyn-site"));
    expect((await POST(post({ prompt: "x" }), ctx("dyn-site"))).status).toBe(429);
    vi.unstubAllGlobals();
    // the owner's inbox query shows real collections and hides the internal _ai rate-limit log
    const shown = await db.all("SELECT collection FROM site_records WHERE site_id = ? AND substr(collection, 1, 1) <> '_'", ["dyn"]);
    expect(shown.length).toBeGreaterThan(0);
    expect(shown.some((r) => String(r.collection).startsWith("_"))).toBe(false);
  });
});
