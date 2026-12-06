import { describe, expect, it } from "vitest";
import { clientScript, injectIntegrations, isServiceRoleKey, validateConfig } from "@/lib/site-integrations";

const jwt = (role: string) => `eyJhbGciOiJIUzI1NiJ9.${btoa(JSON.stringify({ role })).replace(/=+$/, "")}.abcdefghijklmnopqrstuv`;

describe("site integrations", () => {
  it("refuses secret keys", () => {
    expect(isServiceRoleKey(jwt("service_role"))).toBe(true);
    expect(isServiceRoleKey(jwt("anon"))).toBe(false);
    expect(isServiceRoleKey("sb_secret_abcdefghijklmnopqrstuvwxyz")).toBe(true);
    expect("error" in validateConfig("supabase", { url: "https://a.supabase.co", anonKey: jwt("service_role") })).toBe(true);
  });
  it("accepts public supabase / firebase / neon / d1 config", () => {
    expect("config" in validateConfig("supabase", { url: "https://a.supabase.co/", anonKey: jwt("anon") })).toBe(true);
    expect("config" in validateConfig("firebase", { apiKey: "AIza" + "x".repeat(35), databaseURL: "https://x-default-rtdb.firebaseio.com" })).toBe(true);
    expect("error" in validateConfig("firebase", { apiKey: "nope" })).toBe(true);
    expect("config" in validateConfig("neon", { dataApiUrl: "https://ep-a.apirest.us-east-1.aws.neon.tech/neondb/rest/v1" })).toBe(true);
    expect("error" in validateConfig("neon", { dataApiUrl: "https://evil.example.com/rest" })).toBe(true);
    const d = validateConfig("d1", { collections: "bookings, reviews", publicRead: "yes" });
    expect("config" in d && d.config.collections).toBe("bookings,reviews");
    expect("error" in validateConfig("d1", { collections: "Bad Name" })).toBe(true);
  });
  it("builds a script that parses and escapes </script>", () => {
    const s = clientScript([{ provider: "d1", config: { collections: "a</script>b", publicRead: "no" }, enabled: true }], "shop", "https://x.dev");
    expect(() => new Function(s)).not.toThrow();
    expect(s).not.toContain("</script>");
    expect(clientScript([{ provider: "d1", config: { collections: "a" }, enabled: false }], "shop", "https://x.dev")).toBe("");
  });
  it("injects before </body>", () => {
    const out = injectIntegrations([{ content: "<body>x</body>" }], "var a=1;");
    expect(out[0].content).toBe("<body>x<script>var a=1;</script></body>");
  });
});

import { clientScript as _cs, validateConfig as _vc } from "./site-integrations";
describe("ai provider", () => {
  it("exposes WebSide.ai without any token", () => {
    const s = _cs([{ provider: "ai", config: { model: "m" }, enabled: true }], "x", "https://o");
    expect(s).toContain("W.ai=");
    expect(s).not.toContain("SECRET-TOKEN-123");
  });
  it("accepts model only", () => {
    expect(_vc("ai", { model: "gpt" })).toEqual({ config: { model: "gpt" } });
  });
});
