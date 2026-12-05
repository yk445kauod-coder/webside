import { describe, expect, it } from "vitest";
import { tr } from "@/lib/i18n";

describe("i18n", () => {
  it("translates known strings and falls back to the original", () => {
    expect(tr("ar", "Sign in")).toBe("تسجيل الدخول");
    expect(tr("ar", "never-translated string")).toBe("never-translated string");
    expect(tr("en", "Sign in")).toBe("Sign in");
  });
});
