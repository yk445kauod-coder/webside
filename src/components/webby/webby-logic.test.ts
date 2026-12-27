import { describe, expect, it } from "vitest";
import { webbyShows, webbyText } from "./webby-logic";

describe("webby", () => {
  it("shows on marketing and dashboard pages, not in the site editor", () => {
    expect(webbyShows("/")).toBe(true);
    expect(webbyShows("/pricing")).toBe(true);
    expect(webbyShows("/dashboard")).toBe(true);
    expect(webbyShows("/dashboard/billing")).toBe(true);
    expect(webbyShows("/dashboard/sites/my-site")).toBe(false);
    expect(webbyShows("/sudo")).toBe(false);
    expect(webbyShows("/login")).toBe(false);
  });
  it("has text in both languages", () => {
    expect(webbyText("ar").title).toBe("ويبي");
    expect(webbyText("en").hints).toHaveLength(3);
  });
});
