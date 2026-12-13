import { describe, expect, it } from "vitest";
import { parseFillReply } from "./template-fill";

describe("parseFillReply", () => {
  it("reads strict JSON, even inside a code fence", () => {
    expect(parseFillReply('```json\n{"1":"مرحبا","2":"أهلا"}\n```')).toEqual({ 1: "مرحبا", 2: "أهلا" });
  });
  it("keeps the complete pairs of a truncated reply", () => {
    const r = parseFillReply('{"3":"Fresh bread \\"daily\\"","4":"Open late","5":"Cut of');
    expect(r["3"]).toBe('Fresh bread "daily"');
    expect(r["4"]).toBe("Open late");
    expect(r["5"]).toBeUndefined();
  });
  it("returns nothing for plain prose", () => {
    expect(parseFillReply("Sorry, I cannot help")).toEqual({});
  });
});

describe("offlineFill", () => {
  it("uses what the owner typed when the AI is down", async () => {
    const { offlineFill } = await import("./template-fill");
    const r = offlineFill(
      { templateKey: "cafe", name: "النخلة", about: "مطعم مأكولات بحرية في إسكندرية، بنقدم أطباق طازة كل يوم.", phone: "01000000000", lang: "ar" },
      [
        { i: 0, t: "Good coffee slow mornings", kind: "h" },
        { i: 1, t: "We roast small batches of beans every morning and serve them warm.", kind: "t" },
        { i: 2, t: "+44 20 7946 0958", kind: "t" },
        { i: 3, t: "Menu", kind: "a" },
      ],
    );
    expect(r["0"]).toBe("النخلة");
    expect(r["1"]).toContain("مأكولات بحرية");
    expect(r["2"]).toBe("01000000000");
    expect(r["3"]).toBeUndefined();
  });
});
