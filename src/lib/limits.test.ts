import { describe, expect, it } from "vitest";

describe("planOf", () => {
  it("maps plan names from before the two-plan reset to the Menu plan", async () => {
    const { planOf } = await import("./limits");
    expect(planOf("dynamic")).toBe("dynamic");
    expect(planOf("menu")).toBe("menu");
    for (const old of ["free", "pro", "business", "", null, undefined, 3]) expect(planOf(old)).toBe("menu");
  });
});
