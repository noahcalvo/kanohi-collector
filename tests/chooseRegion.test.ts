import { beforeEach, describe, expect, it, vi } from "vitest";
import { PATCH } from "../app/api/me/exploring/route";
import { CANT_EXPLORE, LOOK_WAITING } from "../lib/constants";
import { chooseRegion } from "../lib/exploration/chooseRegion";
import type { RegionKey } from "../lib/exploration/regions";
import type { GameStore } from "../lib/store/gameStore";
import { ALLIES } from "../lib/story/milestones";
import { PACK, PLAYER, owned, playerWith } from "./fakePlayer";

const who = vi.hoisted(() => ({
  userId: null as string | null,
  isGuest: true,
  store: null as unknown,
}));
vi.mock("../lib/auth", () => ({
  getUserId: async () => ({ userId: who.userId, isGuest: who.isGuest }),
}));
vi.mock("../lib/store/prismaStore", () => ({
  get prismaStore() {
    return who.store;
  },
}));
vi.mock("../lib/logger", () => ({
  log: { debug() {}, info() {}, warn() {}, error() {} },
}));

const cantExplore = {
  statusCode: 409,
  message: "Become an ally of all six villages first. Then you can explore the island.",
  extra: { code: CANT_EXPLORE },
};
const lookWaiting = {
  statusCode: 409,
  message: "There's a pack you've already looked into. Open it first, then you can travel.",
  extra: { code: LOOK_WAITING },
};

/** Someone who is an ally of that many villages, and hasn't seen a scene about it. */
async function ally(villages = 6) {
  const store = await playerWith([owned("1"), owned("7")], 2);
  const keys = ALLIES.slice(0, villages).map(({ key }) => key);
  await store.addStoryEntries(PLAYER, keys, new Date());
  await store.saveFavoriteMasks(PLAYER, PACK, ["7", "1"]);
  return store;
}
const choose = (store: GameStore, region: RegionKey | null) => chooseRegion(true, PLAYER, region, store);
const saved = (store: GameStore) => store.getExploring(PLAYER, PACK);

const CLERK = "clerk-1";
/** The same player with an account, whose sign-in is another id than the one their data has. */
function signedIn(base: GameStore): GameStore {
  const theirs = <A extends unknown[], T>(use: (userId: string, ...args: A) => T) =>
    (userId: string, ...args: A) => {
      expect(userId).toBe(PLAYER);
      return use(userId, ...args);
    };
  const store: GameStore = {
    ...base,
    getOrCreateUser: (isGuest, id) => base.getOrCreateUser(true, !isGuest && id === CLERK ? PLAYER : id),
    lockUserPackProgress: theirs(base.lockUserPackProgress),
    getStoryEntries: theirs(base.getStoryEntries),
    getExploring: theirs(base.getExploring),
    getWaitingLook: theirs(base.getWaitingLook),
    saveExploring: theirs(base.saveExploring),
    atomically: (work) => work(store),
  };
  return store;
}

describe("choosing where to explore", () => {
  it("needs all six alliances", async () => {
    const store = await ally(5);
    await expect(choose(store, "ga")).rejects.toMatchObject(cantExplore);
    await expect(choose(store, null)).rejects.toMatchObject(cantExplore);
    expect(await saved(store)).toBeNull();
  });

  it("works from the sixth, before its scene has been seen", async () => {
    const store = await ally();
    expect(await choose(store, "ga")).toBe("ga");
    expect(await saved(store)).toBe("ga");
  });

  it("changes nothing but the destination", async () => {
    const store = await ally();
    const everything = async () =>
      structuredClone({
        masks: await store.getUserMasks(PLAYER),
        timer: await store.getUserPackProgress(PLAYER, PACK),
        favorites: await store.getFavoriteMasks(PLAYER, PACK),
        company: await store.getCompany(PLAYER),
        story: await store.getStoryEntries(PLAYER),
      });
    const before = await everything();
    for (const region of ["ga", "onu", null, "ta"] as const) {
      expect(await choose(store, region)).toBe(region);
      expect(await saved(store)).toBe(region);
      expect(await everything()).toEqual(before);
    }
  });

  it("has to wait while a pack that was looked into does", async () => {
    const store = await ally();
    await choose(store, "ga");
    await store.saveWaitingLook(PLAYER, PACK, ["7", "3"], [null, "blue"]);
    for (const region of ["ta", null] as const) {
      await expect(choose(store, region)).rejects.toMatchObject(lookWaiting);
    }
    // Where they already are is always fine.
    expect(await choose(store, "ga")).toBe("ga");
    expect(await saved(store)).toBe("ga");
    expect(await store.getWaitingLook(PLAYER, PACK)).toEqual(["7", "3"]);
    expect(await store.getPromisedColors(PLAYER, PACK)).toEqual([null, "blue"]);
  });

  it("keeps a region only a newer version knows, until another is chosen", async () => {
    const store = await ally();
    await store.saveExploring(PLAYER, PACK, "a-newer-region");
    // The whole island is what this version shows for it already.
    expect(await choose(store, null)).toBeNull();
    expect(await saved(store)).toBe("a-newer-region");
    expect(await choose(store, "ga")).toBe("ga");
    expect(await saved(store)).toBe("ga");
  });

  it("never saves a region it doesn't know", async () => {
    const store = await ally();
    await expect(choose(store, "kini" as RegionKey)).rejects.toThrow();
    expect(await saved(store)).toBeNull();
  });

  it("works for a player who signed in", async () => {
    const base = await ally();
    const store = signedIn(base);
    expect(await chooseRegion(false, CLERK, "ga", store)).toBe("ga");
    expect(await saved(base)).toBe("ga");
    await base.saveWaitingLook(PLAYER, PACK, ["7", "3"]);
    await expect(chooseRegion(false, CLERK, null, store)).rejects.toMatchObject(lookWaiting);
    expect(await saved(base)).toBe("ga");
  });

  it("checks everything under the lock", async () => {
    const base = await ally();
    let locked = false;
    const needsLock = <A extends unknown[], T>(read: (...args: A) => T) => (...args: A) => {
      expect(locked).toBe(true);
      return read(...args);
    };
    const tx: GameStore = {
      ...base,
      lockUserPackProgress: (...args) => {
        locked = true;
        return base.lockUserPackProgress(...args);
      },
      getStoryEntries: needsLock(base.getStoryEntries),
      getExploring: needsLock(base.getExploring),
      getWaitingLook: needsLock(base.getWaitingLook),
      saveExploring: needsLock(base.saveExploring),
    };
    await choose({ ...tx, atomically: (work) => work(tx) }, "ga");
    expect(await saved(base)).toBe("ga");
  });
});

describe("PATCH /api/me/exploring", () => {
  beforeEach(async () => {
    who.userId = PLAYER;
    who.isGuest = true;
    who.store = await ally();
  });
  const send = async (body: string) => {
    const res = await PATCH(new Request("http://localhost/", { method: "PATCH", body }));
    return { status: res.status, body: await res.json() };
  };

  it("answers with what was saved", async () => {
    for (const region of ["ga", null]) {
      const { status, body } = await send(JSON.stringify({ region }));
      expect([status, body]).toEqual([200, expect.objectContaining({ exploring: region })]);
      expect(await saved(who.store as GameStore)).toBe(region);
    }
  });

  it("saves it for a player who signed in", async () => {
    const base = who.store as GameStore;
    Object.assign(who, { userId: CLERK, isGuest: false, store: signedIn(base) });
    expect(await send('{"region":"ga"}')).toMatchObject({ status: 200, body: { exploring: "ga" } });
    expect(await saved(base)).toBe("ga");
  });

  it("says why it can't be done, and never what a look promised", async () => {
    const store = who.store as GameStore;
    await store.saveWaitingLook(PLAYER, PACK, ["7", "3"], [null, "blue"]);
    const waits = await send(JSON.stringify({ region: "ga" }));
    expect(waits.status).toBe(409);
    expect(waits.body).toMatchObject({ error: lookWaiting.message, code: LOOK_WAITING });
    expect(JSON.stringify(waits.body)).not.toContain("blue");

    who.store = await ally(5);
    const early = await send(JSON.stringify({ region: "ga" }));
    expect(early.status).toBe(409);
    expect(early.body).toMatchObject({ error: cantExplore.message, code: CANT_EXPLORE });
  });

  it.each([
    '{"region":"kini"}',
    '{"region":"a-newer-region"}',
    '{"region":"ga","odds":1}',
    '{"region":3}',
    "{}",
    "[]",
    "not json",
  ])("refuses %s", async (body) => {
    expect(await send(body)).toMatchObject({ status: 409, body: { code: "BAD_REQUEST" } });
    expect(await saved(who.store as GameStore)).toBeNull();
  });

  it("needs a player", async () => {
    who.userId = null;
    expect((await send('{"region":"ga"}')).status).toBe(401);
  });
});
