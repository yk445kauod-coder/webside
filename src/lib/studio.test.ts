import { describe, expect, it } from "vitest";
import { STARTER, applyReply, bundle } from "./studio";

describe("studio", () => {
  it("writes whole files and applies exact edits", () => {
    const r = applyReply(STARTER, "done\n<<<FILE script.js>>>\nlet a = 1;\n<<<END>>>\n<<<EDIT styles.css>>>\n<<<FIND>>>\ncenter\n<<<REPLACE>>>\nstart\n<<<END>>>");
    expect(r.files["script.js"]).toBe("let a = 1;");
    expect(r.files["styles.css"]).toContain("text-align: start");
    expect(r.message).toBe("done");
    expect(r.errors).toEqual([]);
  });
  it("ignores cut-off blocks, unknown files and edits that do not match", () => {
    const r = applyReply(STARTER, "<<<FILE evil.sh>>>\nx\n<<<END>>>\n<<<EDIT script.js>>>\n<<<FIND>>>\nnope\n<<<REPLACE>>>\ny\n<<<END>>>\n<<<FILE index.html>>>\n<h1>cut");
    expect(r.changed).toEqual([]);
    expect(r.files["index.html"]).toBe(STARTER["index.html"]);
    expect(r.errors).toHaveLength(2);
  });
  it("inlines css and js into one page", () => {
    const html = bundle({ ...STARTER, "script.js": "let b = '$&';" });
    expect(html).toContain("let b = '$&';");
    expect(html).not.toContain('href="styles.css"');
  });
});
