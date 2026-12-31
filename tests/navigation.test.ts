import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { isPlainClick } from "../app/lib/plainClick";
import nextConfig from "../next.config.mjs";

const APP = path.resolve(__dirname, "../app");
const playerPages = (readdirSync(APP, { recursive: true }) as string[])
  .filter((file) => path.basename(file) === "page.tsx")
  .filter((file) => readFileSync(path.join(APP, file), "utf8").includes("mePayload("))
  .map((file) => path.dirname(file));

// A link answers at once only if the router already has the next page's placeholders.
describe("the placeholders a link shows first", () => {
  it("finds the pages with player data", () => {
    expect(playerPages).toEqual(expect.arrayContaining(["(home)", "collection", "chronicle", "settings"]));
  });

  // Without one, a prefetch brings the player's data, which could then be shown long after.
  it.each(playerPages)("exist for %s", (page) => {
    expect(existsSync(path.join(APP, page, "loading.tsx"))).toBe(true);
  });

  // The layout comes with the placeholders, so it can open the page before its data is there.
  it.each(playerPages)("give way to a page that opens at once, for %s", (page) => {
    const read = (file: string) => readFileSync(path.join(APP, page, file), "utf8");
    expect(read("layout.tsx")).toMatch(/<\w+Screen>\{children\}<\/\w+Screen>/);
    expect(read("loading.tsx")).toContain("<WhileLoading>");
  });

  it("aren't shared by the whole app, as a prefetch would stop there", () => {
    expect(existsSync(path.join(APP, "loading.tsx"))).toBe(false);
  });

  it("are kept while the player stays on a page, and data isn't", () => {
    const staleTimes = nextConfig.experimental?.staleTimes;
    expect(staleTimes?.static).toBeGreaterThanOrEqual(24 * 60 * 60);
    expect(staleTimes?.dynamic).toBe(0);
  });
});

describe("isPlainClick", () => {
  const click = { button: 0, metaKey: false, ctrlKey: false, shiftKey: false, altKey: false };

  it("is a tap or an ordinary click", () => {
    expect(isPlainClick(click)).toBe(true);
  });

  it.each([{ metaKey: true }, { ctrlKey: true }, { shiftKey: true }, { altKey: true }, { button: 1 }])(
    "leaves %o to the browser, which may open a tab",
    (more) => {
      expect(isPlainClick({ ...click, ...more })).toBe(false);
    },
  );
});
