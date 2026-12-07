import { describe, expect, it } from "vitest";
import { collectionsFromItems, parseFields, syncCollections } from "./data-blocks";

describe("data blocks", () => {
  it("parses fields with latin keys and any-language labels", () => {
    const f = parseFields("name:الاسم, phone:الموبايل, notes, bad key:x, name:dup");
    expect(f.map((x) => x.key)).toEqual(["name", "phone", "notes"]);
    expect(f[0].label).toBe("الاسم");
    expect(f[1].kind).toBe("tel");
    expect(f[2].kind).toBe("textarea");
  });
  it("finds collections, including nested ones, and marks lists as readable", () => {
    const items = [
      { type: "DataForm", props: { id: "a", collection: "bookings" } },
      { type: "Grid", props: { id: "g", items: [{ type: "DataList", props: { id: "b", collection: "reviews" } }] } },
      { type: "DataForm", props: { id: "c", collection: "Bad Name" } },
    ];
    const c = collectionsFromItems(items);
    expect([...c.all].sort()).toEqual(["bookings", "reviews"]);
    expect([...c.read]).toEqual(["reviews"]);
  });
  it("syncs into the d1 integration on dynamic sites only", async () => {
    const mk = (plan: string) => {
      const calls: unknown[][] = [];
      return {
        calls,
        db: {
          all: async (sql: string) => (sql.includes("FROM sites") ? [{ plan }] : []),
          run: async (_s: string, p?: unknown[]) => void calls.push(p ?? []),
        },
      };
    };
    const items = [{ type: "DataForm", props: { collection: "bookings" } }];
    const d = mk("dynamic");
    await syncCollections(d.db, "s1", items);
    expect(JSON.parse(String(d.calls[0][2]))).toEqual({ collections: "bookings", publicRead: "no" });
    const m = mk("menu");
    await syncCollections(m.db, "s1", items);
    expect(m.calls).toHaveLength(0);
  });
});
