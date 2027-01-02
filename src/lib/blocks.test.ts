// @vitest-environment node
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { applyOps, parseReply, render, textSlots, type Library } from "./blocks";
import { LAYOUT_COUNT, PRESETS, fromPreset, vocabOf } from "./presets";

const lib = JSON.parse(readFileSync("public/blocks/library.json", "utf8")) as Library;

describe("block engine", () => {
  it("renders every preset in every layout", () => {
    expect(Object.keys(lib).length).toBeGreaterThan(100);
    for (const p of PRESETS)
      for (let i = 0; i < LAYOUT_COUNT; i++) {
        const doc = fromPreset(p.key, i, lib);
        expect(doc.blocks.length).toBeGreaterThan(4);
        expect(render(doc, lib)).toContain('dir="rtl"');
      }
  });
  it("edits through operations and escapes what it is given", () => {
    const doc = fromPreset("cafe", 0, lib);
    const id = doc.blocks[1].id;
    const slot = textSlots(lib[doc.blocks[1].c])[0].i;
    const r = applyOps(doc, [{ op: "text", id, i: slot, value: "<script>x</script>" }, { op: "link", id, i: 0, value: "javascript:alert(1)" }, { op: "add", c: "nope/1" }, { op: "remove", id: doc.blocks[0].id }], lib, vocabOf("cafe"));
    expect(r.applied).toBe(2);
    expect(render(r.doc, lib)).toContain("&lt;script&gt;x");
    expect(render(r.doc, lib)).not.toContain("javascript:alert");
  });
  it("reads the model's JSON even with text around it", () => {
    expect(parseReply('ok {"say":"تم","ops":[]} bye').say).toBe("تم");
    expect(parseReply("nonsense").ops).toEqual([]);
  });
});
