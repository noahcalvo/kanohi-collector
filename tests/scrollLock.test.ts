import { describe, expect, it } from "vitest";
import { createScrollLock } from "../app/lib/scrollLock";

/** A page scrolled to `scrollY`. Its scrollbar takes `bar` px, and `keepsGutter` can leave that room free. */
function fakePage({ scrollY = 600, bar = 0, keepsGutter = true } = {}) {
  const html: Record<string, string> = { overflow: "", scrollbarGutter: "" };
  const body: Record<string, string> = {
    overflow: "",
    position: "",
    top: "",
    width: "",
    paddingRight: "",
  };
  const page = {
    scrollY,
    innerWidth: 1000,
    scrolls: [] as number[],
    scrollTo(_x: number, y: number) {
      page.scrolls.push(y);
      page.scrollY = y;
    },
    document: {
      body: {
        style: body,
        get offsetWidth() {
          const kept = html.overflow !== "hidden" || (keepsGutter && html.scrollbarGutter === "stable");
          return 1000 - (kept ? bar : 0);
        },
      },
      documentElement: {
        style: html,
        // As Chrome has it: a hidden scrollbar no longer counts, even if its room is kept.
        get clientWidth() {
          return 1000 - (html.overflow === "hidden" ? 0 : bar);
        },
      },
    },
  };
  return { page, html, body };
}

describe("createScrollLock", () => {
  it("holds the page where it is, and puts it back exactly", () => {
    const { page, html, body } = fakePage({ scrollY: 612.5 });
    body.top = "3px";
    const release = createScrollLock(() => page)();
    expect(body).toMatchObject({ position: "fixed", top: "-612.5px", overflow: "hidden" });
    expect(html.overflow).toBe("hidden");

    // A fixed body leaves the page nothing to scroll.
    page.scrollY = 0;
    release();
    expect(page.scrolls).toEqual([612.5]);
    expect(body).toEqual({ overflow: "", position: "", top: "3px", width: "", paddingRight: "" });
    expect(html).toEqual({ overflow: "", scrollbarGutter: "" });
  });

  it.each([
    ["the last opened closes first", [1, 0]],
    ["the first opened closes first", [0, 1]],
  ])("stays until every dialog is gone: %s", (_, order) => {
    const { page, body } = fakePage();
    const lock = createScrollLock(() => page);
    const releases = [lock()];
    page.scrollY = 0;
    releases.push(lock());
    expect(body.top).toBe("-600px");

    releases[order[0]]();
    expect(body.position).toBe("fixed");
    expect(page.scrolls).toEqual([]);

    releases[order[1]]();
    expect(body.position).toBe("");
    expect(page.scrolls).toEqual([600]);
  });

  it("counts a release once", () => {
    const { page, body } = fakePage();
    const lock = createScrollLock(() => page);
    const first = lock();
    const second = lock();
    first();
    first();
    expect(body.position).toBe("fixed");
    second();
    expect(body.position).toBe("");
  });

  it("locks again from wherever the page is by then", () => {
    const { page, body } = fakePage();
    const lock = createScrollLock(() => page);
    lock()();
    page.scrollY = 40;
    lock();
    expect(body.top).toBe("-40px");
  });

  it("takes a page that is bouncing past its top", () => {
    const { page, body } = fakePage({ scrollY: -12 });
    createScrollLock(() => page)();
    expect(body.top).toBe("12px");
  });

  it("keeps the scrollbar's room, so nothing shifts sideways", () => {
    const { page, html, body } = fakePage({ bar: 15 });
    createScrollLock(() => page)();
    expect(html.scrollbarGutter).toBe("stable");
    expect(body.paddingRight).toBe("");
  });

  it("pads the page where the browser can't keep that room", () => {
    const { page, body } = fakePage({ bar: 15, keepsGutter: false });
    createScrollLock(() => page)();
    expect(body.paddingRight).toBe("15px");
  });

  it("leaves a page without a scrollbar as wide as it was", () => {
    const { page, html, body } = fakePage();
    createScrollLock(() => page)();
    expect(html.scrollbarGutter).toBe("");
    expect(body.paddingRight).toBe("");
  });
});
