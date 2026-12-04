import { describe, expect, it } from "vitest";
import { bodyHtml, normalizePages, pageDoc, presetsFor } from "./template-pages";

describe("extra pages", () => {
  it("renders the tiny format safely", () => {
    const js = "java" + "script:alert(1)";
    const sc = "<scr" + "ipt>";
    const h = bodyHtml(`# Hi <b>\n- a\n- b\n![x](https://i.com/a.png)\n![bad](${js})\n[Go](${js})\n[Ok](https://x.com)\n? Q | A\n${sc}alert(1)</scr` + `ipt>`);
    expect(h).toContain("<h2>Hi &lt;b&gt;</h2>");
    expect(h).toContain("<ul><li>a</li><li>b</li></ul>");
    expect(h).toContain('<img src="https://i.com/a.png"');
    expect(h).not.toMatch(new RegExp(`(href|src)="\\s*java` + `script`, "i"));
    expect(h).toContain('href="https://x.com"');
    expect(h).toContain("<details><summary>Q</summary>");
    expect(h).not.toContain(sc);
  });
  it("normalizes: slugs, limits, reserved and duplicate paths", () => {
    const r = normalizePages([{ title: "About", body: "x" }, { title: "About", path: "about", body: "dup" }, { title: "Menu", path: "menu", body: "" }, { title: "", body: "" }, 5, null]);
    expect(r).toEqual([{ path: "about", title: "About", body: "x" }]);
    expect(normalizePages(Array.from({ length: 30 }, (_, i) => ({ title: `P${i}`, body: "" })))?.length).toBe(12);
    expect(normalizePages("nope")).toBeUndefined();
  });
  it("page document has nav, title and no overflow-prone markup", () => {
    const d = pageDoc({ path: "about", title: "من نحن", body: "# x\nhello" }, { dir: "rtl", siteName: "S", head: "", accent: "#ff0000", homeHref: "/s/", homeLabel: "الرئيسية", links: [{ title: "من نحن", href: "/s/about/", path: "about" }] });
    expect(d).toContain('dir="rtl"');
    expect(d).toContain('aria-current="page"');
    expect(d).toContain("--ac:#ff0000");
  });
  it("every business gets presets", () => {
    expect(presetsFor("restaurant").length).toBeGreaterThan(3);
    expect(presetsFor("unknown").map((p) => p.title)).toEqual(["About us", "Contact", "Gallery", "FAQ"]);
  });
});

import { iconUrl, resolveIcon, searchIcons } from "./icon-library";
describe("icon library", () => {
  it("resolves ids, searches in Arabic and English, rejects unknown", () => {
    expect(iconUrl("tree")).toMatch(/^https:\/\/cdn\.jsdelivr\.net\/npm\/@twemoji\/svg@15\.0\.0\/1f333\.svg$/);
    expect(resolveIcon("icon:nope")).toBe("");
    expect(resolveIcon("https://x.com/a.png")).toBe("https://x.com/a.png");
    expect(searchIcons("قهوة")[0].id).toBe("coffee");
    expect(searchIcons("tree").length).toBeGreaterThan(0);
    expect(bodyHtml("![شجرة](icon:tree)")).toContain("1f333.svg");
  });
});

import { movesStyle, normalizeMoves, moveKeyOk } from "./template-moves";
import { renderTemplate } from "./template-site";
import { applyTplOps, templatePrompt, type TplOp } from "./template-agent";
import { listSlots } from "./template-site";
describe("element moves", () => {
  it("normalizes and clamps", () => {
    expect(normalizeMoves({ t3: { x: 5.4, y: 9999 }, i1: { x: 0, y: 0 }, bad: { x: 1, y: 1 }, t2: { x: "a", y: 3 } })).toEqual({ t3: { x: 5, y: 600 }, t2: { x: 0, y: 3 } });
    expect(normalizeMoves([])).toBeUndefined();
    expect(moveKeyOk("t3", 4, 0)).toBe(true);
    expect(moveKeyOk("t4", 4, 0)).toBe(false);
    expect(movesStyle({ t1: { x: 2, y: -3 } })).toContain('[data-ws-m="t1"]{display:inline-block;transform:translate(2px,-3px)}');
  });
  it("published pages wrap only moved text; default output has no wrappers", () => {
    const slots = listSlots("cafe");
    const plain = renderTemplate("cafe", {});
    expect(plain).not.toContain("data-ws-m");
    const moved = renderTemplate("cafe", { moves: { t0: { x: 10, y: 20 }, i0: { x: 5, y: 5 } } });
    expect(moved).toContain('data-ws-m="t0"');
    expect(moved).toContain('data-ws-m="i0"');
    expect(moved).toContain('id="ws-moves"');
    expect(moved).not.toContain("data-ws-t");
    expect(slots.texts.length).toBeGreaterThan(0);
  });
  it("the agent can move and reset elements; bad keys are ignored", () => {
    const n = listSlots("cafe");
    const base = { id: "x", templateKey: "cafe", texts: {}, images: {}, dir: "ltr" as const };
    const r = applyTplOps(base, [{ op: "move", key: "t1", x: 0, y: -20 }, { op: "move", key: "t99999", x: 1, y: 1 }, { op: "move", key: "zz", x: 1, y: 1 }] as unknown as TplOp[], n.texts.length, n.images.length);
    expect(r.applied).toBe(1);
    expect(r.props.moves).toEqual({ t1: { x: 0, y: -20 } });
    expect(applyTplOps(r.props, [{ op: "move_reset" } as TplOp], n.texts.length, n.images.length).props.moves).toBeUndefined();
    expect(templatePrompt(n.texts, r.props)).toContain('"op":"move"');
  });
});

describe("gallery and form", () => {
  it("groups consecutive images into a gallery and keeps a lone image plain", async () => {
    const { bodyHtml } = await import("./template-pages");
    expect(bodyHtml("![a](https://i.com/a.png)\n![b](https://i.com/b.png)")).toContain('class="gal"');
    expect(bodyHtml("![a](https://i.com/a.png)")).not.toContain("gal");
    expect(bodyHtml("![a](https://i.com/a.png)\ntext\n![b](https://i.com/b.png)")).not.toContain("gal");
  });
  it("@form renders an escaped contact form with a honeypot", async () => {
    const { bodyHtml } = await import("./template-pages");
    const h = bodyHtml('@form الاسم, رقم التليفون, الرسالة | ابعت');
    expect(h).toContain("formspree.io");
    expect(h).toContain('type="tel"');
    expect(h).toContain("<textarea");
    expect(h).toContain('name="website"');
    expect(bodyHtml("@form <b>x</b> | <i>y</i>")).not.toContain("<b>");
  });
});
