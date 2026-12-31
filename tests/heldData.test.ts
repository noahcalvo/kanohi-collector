import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SOUND } from "../lib/story/milestones";
import type { FriendsPayload, MePayload, StatusPayload } from "../lib/types";

// Each test gets its own copy, as each browser tab does.
async function openTab() {
  vi.resetModules();
  return {
    ...(await import("../app/lib/heldData")),
    ...(await import("../app/lib/savedChanges")),
  };
}

let tab: Awaited<ReturnType<typeof openTab>>;
beforeEach(async () => {
  vi.useFakeTimers();
  vi.stubGlobal("document", { cookie: "" });
  tab = await openTab();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const me = { scenes: [], company: [] } as unknown as MePayload;
const status: StatusPayload = {
  pack_ready: false,
  time_to_ready: 600,
  time_to_next_pack: 600,
  fractional_units: 0,
  pity_counter: 0,
  stored_packs: 0,
  pack_cap: 2,
  earning_paused: false,
  time_calls: null,
};
const friends: FriendsPayload = { name: "Noah", code: null, can_add: true, friends: [] };

const visitHome = (over: { me?: Partial<MePayload>; status?: Partial<StatusPayload> } = {}) => {
  tab.holdMe({ ...me, ...over.me }, tab.latestChange());
  tab.holdStatus({ ...status, ...over.status }, tab.latestChange());
  tab.holdFriends(friends, tab.latestChange());
  tab.holdAccount({ isGuest: true });
  tab.holdTutorialOver(true);
};
const all = () => [tab.heldPlayer(), tab.heldFriends(), tab.heldHome()];
const NOTHING = [null, null, null];

describe("what the next page can open with", () => {
  it("is nothing at first, as on a full load", () => {
    expect(all()).toEqual(NOTHING);
  });

  it("is what the last page had", () => {
    visitHome();
    expect(tab.heldPlayer()).toEqual({ me, isGuest: true, requestedAfter: undefined });
    expect(tab.heldFriends()?.friends).toEqual(friends);
    expect(tab.heldHome()?.status).toEqual(status);
  });

  it("is nothing once a change was saved, until the data is fetched again", async () => {
    visitHome();
    await tab.saveChange(async () => "ok");
    expect(all()).toEqual(NOTHING);
    visitHome();
    expect(all()).not.toContain(null);
  });

  it("is nothing while a change is being saved, and is back if it's refused", async () => {
    visitHome();
    let refuse = () => {};
    const { ApiError } = await import("../app/lib/fetchJson");
    const saving = tab.saveChange(
      () => new Promise((_, reject) => (refuse = () => reject(new ApiError("x", 409, null, null)))),
    );
    expect(all()).toEqual(NOTHING);
    refuse();
    await expect(saving).rejects.toThrow();
    expect(all()).not.toContain(null);
  });

  it("isn't data that was requested before a change and came after it", async () => {
    const before = tab.latestChange();
    await tab.saveChange(async () => "ok");
    visitHome();
    tab.holdMe(me, before);
    expect(tab.heldPlayer()).toBeNull();
  });

  it("is nothing after someone may have signed in or out", () => {
    visitHome();
    tab.forgetHeld();
    expect(all()).toEqual(NOTHING);
  });
});

describe("Home waits for the server", () => {
  it("with a scene to play", () => {
    const scene = { kind: "sound", keys: [SOUND], characters: [] } as unknown as MePayload["scenes"][number];
    visitHome({ me: { scenes: [scene] } });
    expect(tab.heldPlayer()?.me.scenes).toHaveLength(1);
    expect(tab.heldHome()).toBeNull();
  });

  it("while the tutorial isn't over", () => {
    visitHome();
    tab.holdTutorialOver(false);
    expect(tab.heldHome()).toBeNull();
    expect(tab.heldPlayer()).not.toBeNull();
  });

  it("once a pack is due, and until then its countdown has gone on", () => {
    visitHome();
    vi.advanceTimersByTime(90_000);
    expect(tab.heldHome()?.status).toMatchObject({ time_to_next_pack: 510, time_to_ready: 510 });
    vi.advanceTimersByTime(510_000);
    expect(tab.heldHome()).toBeNull();
  });
});

describe("statusAfter", () => {
  it("counts down to the next use of Vahi too", () => {
    const calls = { ...status, time_calls: { left: 0, next_in_seconds: 100 } };
    expect(tab.statusAfter(calls, 40)?.time_calls).toEqual({ left: 0, next_in_seconds: 60 });
    expect(tab.statusAfter(calls, 100)).toBeNull();
  });

  it("has nothing to count while storage is full", () => {
    const full = { ...status, stored_packs: 2, time_to_ready: 0, time_to_next_pack: null, earning_paused: true };
    expect(tab.statusAfter(full, 9999)).toEqual(full);
  });
});
