// @vitest-environment node
import { describe, expect, it } from "vitest";
describe("vault", () => {
  it("module exports the api", async () => {
    const m = await import("./vault");
    expect(typeof m.unlockVault).toBe("function");
    expect(m.vaultUnlocked()).toBe(false);
  });
});
