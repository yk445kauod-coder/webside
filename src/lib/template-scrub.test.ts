import { describe, expect, it } from "vitest";
import { exampleBrand, scrubMeta, scrubTexts } from "./template-scrub";
import { TEMPLATE_HTML } from "./template-html";
import { renderTemplate } from "./template-site";

describe("template scrub", () => {
  it("strips the author's SEO, JSON-LD and links from every template", () => {
    for (const key of Object.keys(TEMPLATE_HTML)) {
      const out = renderTemplate(key, { siteName: "Nile Cafe" });
      expect(out, key).not.toMatch(/mmrahmanbappi/i);
      expect(out, key).not.toMatch(/ld\+json/i);
      expect(out, key).not.toMatch(/rel="canonical"/i);
      expect(out, key).not.toMatch(/href="(tel|mailto):/i);
      expect(out, key).toContain("<title>Nile Cafe</title>");
      expect(out, key).not.toContain(exampleBrand(TEMPLATE_HTML[key]) || "§§§");
    }
  });
  it("keeps owner overrides and replaces leftovers", () => {
    const r = scrubTexts(["Osteria Lume since 1999", "Call 01273 555 018", "mail ciao@x.com", "Hello"], { "3": "Hi" }, "Osteria Lume", "Nile");
    expect(r["0"]).toBe("Nile since 1999");
    expect(r["1"]).toBe("Call —");
    expect(r["2"]).toBe("mail —");
    expect(r["3"]).toBe("Hi");
  });
  it("metadata description becomes the site name", () => {
    expect(scrubMeta('<head><title>X | Y</title><meta name="description" content="Free template"></head>', "Nile")).toContain('content="Nile"');
  });
});

describe("example prices and reviews", () => {
  it("blanks money in slots", async () => {
    const { scrubTexts } = await import("./template-scrub");
    const o = scrubTexts(["$4.50", "£39", "From €20k", "Free over $150", "hello"], {}, "", "");
    expect(o).toEqual({ 0: "—", 1: "—", 2: "From —", 3: "Free over —" });
  });
  it("every template stays free of example prices and fake reviews", async () => {
    const { renderTemplate } = await import("./template-site");
    const { TEMPLATE_HTML } = await import("./template-html");
    for (const k of Object.keys(TEMPLATE_HTML)) {
      const h = renderTemplate(k, { siteName: "نور", dir: "rtl" } as never);
      const txt = h.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, " ").replace(/<[^>]+>/g, " ");
      expect(txt, k).not.toMatch(/[$€£]\s?\d/);
      expect(h, k).not.toContain("mmrahmanbappi");
    }
    expect(renderTemplate("shop", { siteName: "نور" } as never)).toContain('id="ws-norev"');
  });
});

describe("example prose", () => {
  it("never shows example sentences on a customer site", async () => {
    const { scrubTexts, exampleLeft } = await import("./template-scrub");
    const slots = ["Home", "We bake fresh sourdough every morning in Boston", "Order now"];
    expect(scrubTexts(slots, {}, "", "نور")).toEqual({ 1: "اكتب نصك هنا" });
    expect(scrubTexts(slots, {}, "", "Nour", false)).toEqual({ 1: "Write your text here" });
    expect(scrubTexts(slots, { 1: "خبزنا طازج" }, "", "نور")).toEqual({ 1: "خبزنا طازج" });
    expect(exampleLeft(slots, {})).toEqual([1]);
    expect(exampleLeft(slots, { 1: "خبزنا طازج" })).toEqual([]);
  });
});

describe("brand split across elements", () => {
  it("replaces every piece of the example name", async () => {
    const { renderTemplate } = await import("./template-site");
    for (const [k, w] of [["autorepair", "Torque"], ["travel", "Far"], ["restaurant", "Osteria"], ["hotel", "PALMERA"]] as const) {
      const html = renderTemplate(k, { siteName: "النور", dir: "rtl" }).replace(/<(script|style)[\s\S]*?<\/\1>/g, "");
      expect(html.toLowerCase(), k).not.toContain(w.toLowerCase());
    }
  });
});

describe("template credits", () => {
  it("removes photo and template credits from every template", async () => {
    const { TEMPLATE_CATALOG, renderTemplate } = await import("./template-site");
    for (const t of TEMPLATE_CATALOG) {
      const h = renderTemplate(t.key, { siteName: "النور" }).replace(/<(script|style)[\s\S]*?<\/\1>/g, "");
      expect(h, t.key).not.toMatch(/Free HTML Templates|>Unsplash<|Photos:/);
    }
  });
});

describe("zero template text on a customer's site", () => {
  it("replaces every text slot of every template with a placeholder until it is written", async () => {
    const { renderTemplate, listSlots } = await import("./template-site");
    const { TEMPLATE_HTML } = await import("./template-html");
    const { placeholderFor } = await import("./template-scrub");
    const same = new Set([placeholderFor("t", "x", true), placeholderFor("t", "x", false), placeholderFor("h", "x", true), placeholderFor("h", "x", false), placeholderFor("a", "x", true), placeholderFor("a", "x", false), placeholderFor("b", "x", true), placeholderFor("b", "x", false)]);
    for (const k of Object.keys(TEMPLATE_HTML)) {
      const out = renderTemplate(k, { siteName: "نور", dir: "rtl" });
      const { texts } = listSlots(k);
      const visible = out.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, " ");
      const leaked = texts.filter((t) => /\p{L}/u.test(t) && !same.has(t) && visible.includes(`>${t.replace(/&/g, "&amp;")}<`));
      expect(leaked, k).toEqual([]);
    }
  });
  it("shows what goes where and keeps what the owner or the AI wrote", async () => {
    const { renderTemplate, listSlots } = await import("./template-site");
    const slots = listSlots("restaurant");
    const h = slots.kinds.findIndex((x) => x === "h");
    const out = renderTemplate("restaurant", { siteName: "نور", dir: "rtl", texts: { [h]: "مطعم نور" } });
    expect(out).toContain("مطعم نور");
    expect(out).toContain(">عنوان هنا<");
    expect(renderTemplate("restaurant", { siteName: "Nour", dir: "ltr" })).toContain(">Heading<");
  });
});

describe("template data inside scripts and attributes", () => {
  it("never leaves example data in page scripts, alt text or field hints", async () => {
    const { renderTemplate } = await import("./template-site");
    const { scrubScripts, scrubAttrs } = await import("./template-scrub");
    const js = scrubScripts(`<script>const D=[{n:"Burrata and heritage tomatoes",c:"mains",s:".toggle button",k:"Starters"}];x.className="btn btn-primary";</script>`);
    expect(js).not.toContain("Burrata");
    expect(js).toContain('"mains"');
    expect(js).toContain('".toggle button"');
    expect(js).toContain("btn btn-primary");
    const at = scrubAttrs('<img src="a.jpg" alt="White house with a pool"><input placeholder="Enter your postcode"><a title="Our shop" href="#">x</a>');
    expect(at).toContain('alt=""');
    expect(at).not.toMatch(/postcode|Our shop|White house/);
    for (const k of ["pizza", "school", "realestate", "dental"]) {
      const out = renderTemplate(k, { siteName: "نور", dir: "rtl" });
      expect(out, k).not.toMatch(/Desert Cove|Roman fort|Hannah Ortiz|Check-up and exam|Enter your postcode/);
    }
  });
});

describe("script text slots", () => {
  it("are numbered after the page's own slots and take the owner's or AI's text", async () => {
    const { listSlots, renderTemplate } = await import("./template-site");
    const { scriptTexts } = await import("./template-scrub");
    const { TEMPLATE_HTML } = await import("./template-html");
    const s = listSlots("pizza");
    const own = s.texts.length - scriptTexts(TEMPLATE_HTML.pizza).length;
    expect(s.kinds).toHaveLength(s.texts.length);
    expect(own).toBeGreaterThan(10);
    expect(s.texts[own]).toMatch(/\p{L}/u);
    const out = renderTemplate("pizza", { siteName: "نور", dir: "rtl", texts: { [own]: `بيتزا "نور" \${x}` } });
    expect(out).toContain("بيتزا");
    expect(out).not.toContain(s.texts[own]);
  });
});

describe("text written into markup by scripts", () => {
  it("replaces the words between tags and ${} expressions, keeps the code", async () => {
    const { scrubScripts, scriptTexts } = await import("./template-scrub");
    const html = "<script>el.innerHTML=`<b class=\"cl\">● Closed now</b> · opens ${t} today`;</script>";
    expect(scriptTexts(html)).toEqual(["● Closed now", "· opens", "today"]);
    const out = scrubScripts(html, false);
    expect(out).not.toMatch(/Closed now|opens|today/);
    expect(out).toContain("${t}");
    expect(out).toContain('<b class="cl">');
    expect(scrubScripts(html, true, { "1": "مفتوح <الآن>" }, 0)).toContain("مفتوح &lt;الآن&gt;");
  });
});

describe("business metadata on a customer's site", () => {
  it("writes the owner's description and LocalBusiness data, and nothing of the template's", async () => {
    const { renderTemplate } = await import("./template-site");
    const out = renderTemplate("restaurant", {
      siteName: "النخلة",
      dir: "rtl",
      biz: { about: "مطعم مأكولات بحرية في إسكندرية", phone: "01000000000", address: "شارع الكورنيش، إسكندرية" },
    });
    const ld = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(out);
    expect(ld).not.toBeNull();
    const j = JSON.parse(ld![1]);
    expect(j["@type"]).toBe("Restaurant");
    expect(j.name).toBe("النخلة");
    expect(j.telephone).toBe("01000000000");
    expect(j.address.streetAddress).toContain("الكورنيش");
    expect(out).toMatch(/name="description" content="مطعم مأكولات بحرية/);
    expect(renderTemplate("restaurant", { siteName: "النخلة", dir: "rtl" })).not.toContain("application/ld+json");
  });
});
