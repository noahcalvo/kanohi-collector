import { beforeEach, describe, expect, it, vi } from "vitest";

// Each test gets its own copy, as each browser tab does.
let changes: typeof import("../app/lib/savedChanges");
beforeEach(async () => {
  vi.resetModules();
  changes = await import("../app/lib/savedChanges");
});

const noop = () => {};

describe("server data that a page was given", () => {
  it("is trusted on arrival, and again when nothing was saved in between", () => {
    const home = {};
    expect(changes.isOutdated(home)).toBe(false);
    changes.trackPage(home, noop)();
    expect(changes.isOutdated(home)).toBe(false);
  });

  it("is outdated on coming back after a change made on that page", () => {
    const home = {};
    const leave = changes.trackPage(home, noop);
    changes.startSave()();
    leave();
    expect(changes.isOutdated(home)).toBe(true);
  });

  it("is outdated on coming back after a change made on another page", () => {
    const home = {};
    changes.trackPage(home, noop)();
    const leaveCollection = changes.trackPage({}, noop);
    changes.startSave()();
    leaveCollection();
    expect(changes.isOutdated(home)).toBe(true);
  });

  it("is trusted when it was requested after the change", () => {
    const leave = changes.trackPage({}, noop);
    changes.startSave()();
    leave();
    expect(changes.isOutdated({})).toBe(false);
  });

  it("is outdated when a change was saved while it was loading", () => {
    const leave = changes.trackPage({}, noop);
    const saved = changes.startSave();
    leave();
    saved();
    expect(changes.isOutdated({})).toBe(true);
  });
});

describe("a change that is saved after its page was left", () => {
  it("tells the page now showing", () => {
    const leave = changes.trackPage({}, noop);
    const saved = changes.startSave();
    leave();
    const refetch = vi.fn();
    changes.trackPage({}, refetch);
    saved();
    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it("leaves the page that made it to refresh itself", () => {
    const refetch = vi.fn();
    changes.trackPage({}, refetch);
    changes.startSave()();
    expect(refetch).not.toHaveBeenCalled();
  });

  it("doesn't tell a page that is gone", () => {
    const refetch = vi.fn();
    const leave = changes.trackPage({}, refetch);
    const saved = changes.startSave();
    leave();
    saved();
    expect(refetch).not.toHaveBeenCalled();
  });
});
