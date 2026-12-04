import { describe, expect, it } from "vitest";
import { applyTplOps, templatePrompt, type TplOp } from "./template-agent";
import { listSlots, renderTemplate, type TemplateProps } from "./template-site";
import { themeVars } from "./template-sections";

const base = (): TemplateProps => ({ id: "t", templateKey: "cafe", texts: {}, images: {}, dir: "rtl" });
const n = listSlots("cafe");

describe("template agent", () => {
  it("prompt exposes sections and colour variables", () => {
    const p = templatePrompt(n.texts, base());
    expect(p).toContain("section#menu-sec");
    expect(p).toContain(themeVars("cafe")[0].name + "=");
  });
  it("changes colours, hides and moves sections, rejects junk", () => {
    const v = themeVars("cafe")[0].name;
    const ops = [
      { op: "theme", vars: { [v]: "#101010", "--hack": "red" } },
      { op: "section", i: 3, action: "hide" },
      { op: "section", i: 2, action: "down" },
      { op: "section", i: 99, action: "hide" },
      { op: "section", i: 1, action: "explode" },
    ] as unknown as TplOp[];
    const r = applyTplOps(base(), ops, n.texts.length, n.images.length);
    expect(r.applied).toBe(3);
    expect(r.props.theme).toEqual({ [v]: "#101010" });
    expect(r.props.sections?.hidden).toEqual([3]);
    const html = renderTemplate("cafe", r.props);
    expect(html).toContain(`:root{${v}:#101010}`);
    expect(html).toContain("data-ws-hide");
  });
  it("hiding is reversible", () => {
    const hid = applyTplOps(base(), [{ op: "section", i: 3, action: "hide" }], 9, 9).props;
    const shown = applyTplOps(hid, [{ op: "section", i: 3, action: "show" }], 9, 9).props;
    expect(shown.sections).toBeUndefined();
  });
});

describe("first menu item hides the template's own sample menu", () => {
  it("cafe: menu-sec hidden once, not re-hidden after the owner shows it again", () => {
    const add = { op: "menu_add", category: "Hot", name: "Latte", price: "40" } as TplOp;
    const a = applyTplOps(base(), [add], n.texts.length, n.images.length).props;
    expect(a.sections?.hidden).toEqual([3]);
    const shown = applyTplOps(a, [{ op: "section", i: 3, action: "show" } as TplOp], n.texts.length, n.images.length).props;
    const b = applyTplOps(shown, [{ ...add, name: "Mocha" } as TplOp], n.texts.length, n.images.length).props;
    expect(b.sections).toBeUndefined();
  });
});

describe("dynamic pages via the agent", () => {
  it("adds, edits and removes pages; ignores junk", () => {
    const ops = [
      { op: "page_add", title: "من نحن", body: "# حكايتنا\nنص" },
      { op: "page_add", title: "Menu", path: "menu", body: "reserved" },
      { op: "page_add", body: "no title" },
      { op: "page_set", path: "nope", body: "x" },
    ] as unknown as TplOp[];
    const a = applyTplOps(base(), ops, n.texts.length, n.images.length);
    expect(a.applied).toBe(1);
    const path = a.props.pages![0].path;
    expect(path).toMatch(/^page-1$|^[a-z0-9-]+$/);
    const b = applyTplOps(a.props, [{ op: "page_set", path, body: "جديد" } as TplOp], 9, 9).props;
    expect(b.pages![0]).toMatchObject({ title: "من نحن", body: "جديد" });
    expect(applyTplOps(b, [{ op: "page_remove", path } as TplOp], 9, 9).props.pages).toBeUndefined();
    expect(templatePrompt(n.texts, b)).toContain(`${path}|من نحن|جديد`);
  });
});

import { honestReply } from "./template-agent";
describe("honestReply", () => {
  it("flags nothing applied and partial applies, leaves full success alone", () => {
    expect(honestReply("تمام غيرت", 2, 0)).toContain("مفيش حاجة اتغيّرت");
    expect(honestReply("تمام", 3, 1)).toContain("1 من 3");
    expect(honestReply("تمام", 2, 2)).toBe("تمام");
    expect(honestReply("ردّ", 0, 0)).toContain("مفيش تغيير اتعمل");
  });
});

import { parseTplReply } from "./template-agent";
describe("harness tolerance", () => {
  it("parses fenced JSON with trailing commas", () => {
    const r = parseTplReply('```json\n{"reply":"تم","ops":[{"op":"text","i":1,"v":"x"},],}\n```');
    expect(r.parsed).toBe(true);
    expect(r.ops).toHaveLength(1);
  });
  it("reports non-JSON as not parsed", () => {
    expect(parseTplReply("sure, done!").parsed).toBe(false);
  });
  it("explains refused ops", () => {
    const n = listSlots("restaurant");
    const r = applyTplOps({ id: "t", templateKey: "restaurant", texts: {}, images: {}, dir: "ltr" } as TemplateProps, [{ op: "text", i: 9999, v: "x" }, { op: "bogus" } as unknown as TplOp], n.texts.length, n.images.length);
    expect(r.applied).toBe(0);
    expect(r.rejected[0]).toMatch(/slot 9999 does not exist/);
    expect(r.rejected[1]).toMatch(/unknown op/);
  });
});

describe("full-builder ops", () => {
  const base = { id: "t", templateKey: "cafe", texts: {}, images: {}, dir: "ltr" as const };
  it("adds, edits and removes blocks", async () => {
    const { applyTplOps } = await import("./template-agent");
    let r = applyTplOps(base, [{ op: "block_add", body: "## Offers\n- Two for one" }], 10, 4);
    expect(r.props.blocks).toEqual(["## Offers\n- Two for one"]);
    r = applyTplOps(r.props, [{ op: "block_set", n: 0, body: "## New" }], 10, 4);
    expect(r.props.blocks).toEqual(["## New"]);
    r = applyTplOps(r.props, [{ op: "block_remove", n: 0 }], 10, 4);
    expect(r.props.blocks).toBeUndefined();
  });
  it("changes a real link and rejects javascript:", async () => {
    const { applyTplOps } = await import("./template-agent");
    const { listLinks, renderTemplate } = await import("./template-site");
    const l = listLinks("cafe")[0];
    expect(l).toBeTruthy();
    const ok = applyTplOps(base, [{ op: "link", from: l, to: "tel:+201000000000" }], 10, 4);
    expect(ok.applied).toBe(1);
    expect(renderTemplate("cafe", ok.props)).toContain('href="tel:+201000000000"');
    expect(applyTplOps(base, [{ op: "link", from: l, to: "javascript:alert(1)" }], 10, 4).applied).toBe(0);
    expect(applyTplOps(base, [{ op: "link", from: "https://evil.example", to: "tel:1" }], 10, 4).applied).toBe(0);
  });
  it("renders blocks before the footer", async () => {
    const { renderTemplate } = await import("./template-site");
    const html = renderTemplate("cafe", { blocks: ["## Hello block"] });
    expect(html.indexOf("Hello block")).toBeGreaterThan(0);
    expect(html.indexOf("Hello block")).toBeLessThan(html.toLowerCase().indexOf("<footer"));
  });
});
