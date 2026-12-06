import { afterEach, describe, expect, it } from "vitest";
import { decryptSecret, encryptSecret, secretsConfigured } from "./secrets";

describe("site secrets", () => {
  afterEach(() => { delete process.env.WS_SECRET_KEY; });
  it("refuses to store without WS_SECRET_KEY", async () => {
    expect(secretsConfigured()).toBe(false);
    await expect(encryptSecret("s1", "ai", "x")).rejects.toThrow();
  });
  it("round-trips, never contains the plaintext, and is bound to site+name", async () => {
    process.env.WS_SECRET_KEY = "a-long-enough-test-key-123";
    const enc = await encryptSecret("s1", "ai", "my-token-value");
    expect(enc).not.toContain("my-token-value");
    expect(await decryptSecret("s1", "ai", enc)).toBe("my-token-value");
    expect(await decryptSecret("s2", "ai", enc)).toBeNull();
    expect(await decryptSecret("s1", "other", enc)).toBeNull();
  });
});
