import { describe, expect, it } from "vitest";
import { cleanFields, csvCell, toCsv, wireForms, FORM_PLACEHOLDER } from "./forms";
import { renderSite } from "./publish/render";
import { makeTemplateBlock } from "./template-site";

describe("forms", () => {
  it("cleans posted fields", () => {
    expect(cleanFields([["name", "  Ali "], ["_gotcha", "x"], ["empty", " "], ["file", new Blob([]) as never]])).toEqual({ name: "Ali" });
  });
  it("csv escapes and defuses formulas", () => {
    expect(csvCell('a,"b"')).toBe('"a,""b"""');
    expect(csvCell("=HYPERLINK(1)")).toBe("'=HYPERLINK(1)");
    expect(toCsv([{ created_at: "d", data: { a: "1" } }, { created_at: "e", data: { b: "2" } }])).toContain("d,1,\r\ne,,2");
  });
  it("wires the placeholder action", () => {
    expect(wireForms(`<form action="${FORM_PLACEHOLDER}">`, "https://x/api/forms/s")).toBe('<form action="https://x/api/forms/s">');
  });
});
