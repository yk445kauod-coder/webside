import { describe, expect, it } from "vitest";
import { bundle } from "./studio";
import { CAFE } from "./studio-cafe";

describe("cafe starter", () => {
  it("bundles into one page with a script that parses", () => {
    expect(bundle(CAFE)).toContain("wa.me");
    expect(() => new Function(CAFE["script.js"])).not.toThrow();
  });
});
