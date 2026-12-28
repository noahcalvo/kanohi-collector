import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Each test gets its own copy, as each browser tab does.
async function openTab() {
  vi.resetModules();
  return {
    ...(await import("../app/lib/savedChanges")),
    ...(await import("../app/lib/fetchJson")),
  };
}

let tab: Awaited<ReturnType<typeof openTab>>;
beforeEach(async () => {
  vi.stubGlobal("document", { cookie: "" });
  tab = await openTab();
});
afterEach(() => {
  vi.unstubAllGlobals();
});

const save = () => tab.saveChange(async () => "ok");

// What the server hands back with data that is requested now.
function request(): string | undefined {
  const pair = document.cookie.split(";")[0];
  return pair.startsWith(`${tab.LAST_CHANGE_COOKIE}=`) ? pair.split("=")[1] : undefined;
}

describe("isOutdated", () => {
  it("trusts everything until something is saved", () => {
    expect(tab.isOutdated(request())).toBe(false);
  });

  it("trusts data after a full load, whatever an earlier visit left in the cookie", async () => {
    await save();
    tab = await openTab();
    expect(tab.isOutdated(request())).toBe(false);
  });

  it("distrusts Home prefetched before an equip, opened by way of Settings", async () => {
    const leaveCollection = tab.trackPage(() => {});
    const home = request();
    await save();
    leaveCollection();
    expect(tab.isOutdated(home)).toBe(true);
  });

  it("still distrusts that data when back brings it up again", async () => {
    const leaveCollection = tab.trackPage(() => {});
    const home = request();
    await save();
    leaveCollection();
    expect(tab.isOutdated(home)).toBe(true);
    tab.trackPage(() => {})();
    tab.trackPage(() => {})();
    expect(tab.isOutdated(home)).toBe(true);
  });

  it("trusts data whose request carried the latest change", async () => {
    await save();
    expect(tab.isOutdated(request())).toBe(false);
  });

  it("distrusts data requested between two changes", async () => {
    await save();
    const between = request();
    await save();
    expect(tab.isOutdated(between)).toBe(true);
  });

  it("distrusts data requested while the change was being saved", async () => {
    let finish = () => {};
    const saving = tab.saveChange(() => new Promise<void>((resolve) => (finish = resolve)));
    const during = request();
    finish();
    await saving;
    expect(tab.isOutdated(during)).toBe(true);
  });

  it("distrusts data carrying another tab's change, until this tab puts its own back", async () => {
    await save();
    const other = await openTab();
    await other.saveChange(async () => "ok");
    expect(tab.isOutdated(request())).toBe(true);
    tab.trackPage(() => {});
    expect(tab.isOutdated(request())).toBe(false);
  });

  it("distrusts everything after a change when cookies are blocked", async () => {
    vi.stubGlobal("document", { get cookie() { return ""; }, set cookie(_: string) {} });
    await save();
    expect(tab.isOutdated(request())).toBe(true);
  });
});

describe("saveChange", () => {
  it("returns the result", async () => {
    await expect(save()).resolves.toBe("ok");
  });

  it.each([
    ["a lost connection", () => new TypeError("Failed to fetch"), true],
    ["a 500", () => new tab.ApiError("x", 500, null, null), true],
    ["a 504", () => new tab.ApiError("x", 504, null, null), true],
    // The routes answer 400 for any error they don't recognise, database ones included.
    ["a 400", () => new tab.ApiError("x", 400, null, null), true],
    ["a 401", () => new tab.ApiError("x", 401, null, null), false],
    ["a 409", () => new tab.ApiError("x", 409, null, null), false],
  ])("after %s, passes the error on and counts it only if it may have saved", async (_, make, counted) => {
    const before = request();
    const err = make();
    await expect(tab.saveChange(() => Promise.reject(err))).rejects.toBe(err);
    expect(tab.isOutdated(before)).toBe(counted);
    expect(tab.latestChange() !== null).toBe(counted);
  });

  it("tells pages opened since it was sent, not the one that sent it", async () => {
    const sender = vi.fn();
    const next = vi.fn();
    const leaveSender = tab.trackPage(sender);
    let finish = () => {};
    const saving = tab.saveChange(() => new Promise<void>((resolve) => (finish = resolve)));
    leaveSender();
    tab.trackPage(next);
    finish();
    await saving;
    expect(next).toHaveBeenCalledTimes(1);
    expect(sender).not.toHaveBeenCalled();

    await save();
    expect(next).toHaveBeenCalledTimes(1);
  });
});
