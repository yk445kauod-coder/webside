// @vitest-environment node
import { describe, expect, it } from "vitest";
import { renderSite } from "./render";
import { clientScript } from "@/lib/site-integrations";
import { sanitizeItems } from "@/puck/sanitize";

describe("backend blocks publish", () => {
  it("DataForm/DataList survive sanitising and render bound markup", () => {
    const items = [
      { type: "DataForm", props: { id: "f", collection: "bookings", title: "احجز", fields: "name:الاسم, phone:الموبايل", submitLabel: "ابعت", successText: "تمام" } },
      { type: "DataList", props: { id: "l", collection: "reviews", title: "آراء", empty: "فاضي" } },
    ];
    const s = sanitizeItems(items);
    expect(s.ok && s.items.length).toBe(2);
    const r = renderSite("s", "S", { home: { title: "Home", path: "/", blocks: (s.ok ? s.items : []) as never[] } } as never);
    if ("error" in r) throw new Error(r.error);
    const html = r.files[0].content;
    expect(html).toContain('data-ws-collection="bookings"');
    expect(html).toContain('name="phone"');
    expect(html).toContain('data-ws-list="reviews"');
    const script = clientScript([{ provider: "d1", config: { collections: "bookings,reviews", publicRead: "yes" }, enabled: true }], "s", "https://o");
    expect(() => new Function(script)).not.toThrow();
  });
});
