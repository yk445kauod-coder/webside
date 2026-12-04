import { describe, expect, it } from "vitest";
import { cleanPhone } from "./phone";

describe("cleanPhone", () => {
  it("accepts Egyptian and international numbers", () => {
    expect(cleanPhone("010 0123 4567")).toBe("01001234567");
    expect(cleanPhone("٠١٠٠١٢٣٤٥٦٧")).toBe("01001234567");
    expect(cleanPhone("+20 100 123 4567")).toBe("+201001234567");
    expect(cleanPhone("0020 100 123 4567")).toBe("+201001234567");
  });
  it("rejects junk", () => {
    for (const bad of ["123", "abc", "0100", "+0123456789", "01301234567"]) expect(cleanPhone(bad)).toBe("");
  });
});
