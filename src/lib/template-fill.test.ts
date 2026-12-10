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
