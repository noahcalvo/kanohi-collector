import { beforeEach, describe, expect, it, vi } from "vitest";
import { wearMask } from "../lib/company/wear";
import {
  mePayload,
  openGiftForUser,
  openPackForUser,
  openTimePackForUser,
  openTutorialCommonsOnlyPack,
} from "../lib/engine";
import { LITTLE_SHOP, NO_FAVORITES } from "../lib/favorites";
import { isLook } from "../lib/packs/look";
import { saveFavorites } from "../lib/saveFavorites";
import type { GameStore } from "../lib/store/gameStore";
import type { LookChoice, OpenResult, User } from "../lib/types";
import { PACK, PLAYER, owned, playerWith, withLocks } from "./fakePlayer";

// A worn Ruru always finds a favorite here, so a pack that shouldn't use them can't just miss.
vi.mock("../lib/constants", async (original) => ({
  ...(await original<typeof import("../lib/constants")>()),
  FAVORITE_STEP: { "11": 100 },
  FAVORITE_SHARE_LIMIT: 1,
}));
const who = vi.hoisted(() => ({ userId: null as string | null, store: null as unknown }));
vi.mock("../lib/auth", () => ({
  getUserId: async () => ({ userId: who.userId, isGuest: true }),
}));
vi.mock("../lib/store/prismaStore", () => ({
  get prismaStore() {
    return who.store;
  },
}));
vi.mock("../lib/logger", () => ({
  log: { debug() {}, info() {}, warn() {}, error() {} },
}));

const HAU = "1";
const HUNA = "7";
const RURU = "11";
const VAHI = "13";
const PICKED = { common: HUNA, rare: HAU };

/** Someone with every mask, and Whenua in a Ruru, who has dreamed of the little shop. */
async function shopkeeper({ memory = true, seen = true, searching = true, without = "" } = {}) {
  const special: Record<string, Parameters<typeof owned>[1]> = {
    // The levels that the crab's packs come with, in the colors of Ta-Wahi.
    [HAU]: { level: 2, unlocked_colors: ["standard", "red"] },
    [HUNA]: { level: 5, unlocked_colors: ["standard", "orange"] },
    [RURU]: { unlocked_colors: searching ? ["standard", "dark gray"] : ["standard"] },
    [VAHI]: { unlocked_colors: ["gold"], equipped_color: "gold" },
  };
  const ids = Array.from({ length: 13 }, (_, i) => String(i + 1)).filter((id) => id !== without);
  const store = await playerWith(ids.map((id) => owned(id, special[id])));
  if (memory) await store.addStoryEntries(PLAYER, [LITTLE_SHOP], new Date());
  if (memory && seen) await store.markStorySeen(PLAYER, [LITTLE_SHOP], new Date());
  return store;
}

const saved = (store: GameStore) => store.getFavoriteMasks(PLAYER, PACK);

describe("choosing favorites", () => {
  it("changes one rarity and leaves the other as it is", async () => {
    const store = await shopkeeper();
    const save = (change: Parameters<typeof saveFavorites>[2]) =>
      saveFavorites(true, PLAYER, change, store);
    expect(await save({ common: "7" })).toEqual({ common: "7", rare: null });
    expect(await save({ rare: "1" })).toEqual({ common: "7", rare: "1" });
    expect(await save({ common: "9" })).toEqual({ common: "9", rare: "1" });
    expect(await save({})).toEqual({ common: "9", rare: "1" });
    expect(await save({ common: undefined, rare: null })).toEqual({ common: "9", rare: null });
    expect(await saved(store)).toEqual(["9"]);
  });

  it("keeps both when two tabs each pick another rarity at once", async () => {
    const store = withLocks(await shopkeeper());
    await Promise.all([
      saveFavorites(true, PLAYER, { common: "7" }, store),
      saveFavorites(true, PLAYER, { rare: "1" }, store),
    ]);
    expect(await saved(store)).toEqual(["7", "1"]);
  });

  it.each([
    ["a Rare as the Common", { common: "1" }],
    ["a Common as the Rare", { rare: "7" }],
    ["Vahi", { rare: VAHI }],
    ["a mask that doesn't exist", { common: "99" }],
    ["no name at all", { common: "" }],
    ["a mask they don't own", { common: "12" }],
    ["a good one beside a bad one", { common: "7", rare: VAHI }],
  ])("refuses %s, and saves nothing", async (_, change) => {
    const store = await shopkeeper({ without: "12" });
    await saveFavorites(true, PLAYER, { common: "9" }, store);
    await expect(saveFavorites(true, PLAYER, change, store)).rejects.toThrow();
    expect(await saved(store)).toEqual(["9"]);
  });

  it("refuses everything before the memory", async () => {
    const store = await shopkeeper({ memory: false });
    await expect(saveFavorites(true, PLAYER, { common: "7" }, store)).rejects.toThrow();
    expect(await saved(store)).toEqual([]);
  });

  it("can happen during the scene, before it counts as seen", async () => {
    const store = await shopkeeper({ seen: false });
    expect(await saveFavorites(true, PLAYER, PICKED, store)).toEqual(PICKED);
  });
});

describe("the route", () => {
  let store: GameStore;

  beforeEach(async () => {
    store = await shopkeeper();
    Object.assign(who, { userId: PLAYER, store });
  });

  const send = async (body: unknown) => {
    const { POST } = await import("../app/api/favorites/route");
    const res = await POST(
      new Request("http://localhost/", { method: "POST", body: JSON.stringify(body) }),
    );
    return { status: res.status, body: await res.json() };
  };

  it("saves a choice and answers with both", async () => {
    await send({ common: "7" });
    expect(await send({ rare: "1" })).toEqual({ status: 200, body: { favorites: PICKED } });
    expect(await send({ common: null })).toEqual({
      status: 200,
      body: { favorites: { common: null, rare: "1" } },
    });
  });

  it("refuses what it doesn't know", async () => {
    expect((await send({ mythic: "13" })).status).toBe(400);
    expect((await send({ common: 7 })).status).toBe(400);
    expect((await send({ common: "1" })).status).toBe(400);
    who.userId = null;
    expect((await send({ common: "7" })).status).toBe(400);
    expect(await saved(store)).toEqual([]);
  });
});

type Open = (store: GameStore, user: User, seed: string) => Promise<OpenResult>;
const opened = (answer: Awaited<ReturnType<typeof openPackForUser>>): OpenResult => {
  if (isLook(answer)) throw new Error("Got a look without asking for one");
  return answer;
};
const ordinary: Open = async (store, user, seed) =>
  opened(await openPackForUser(user, PACK, { seed }, store));
const gift = (key: string): Open => (store, user, seed) => openGiftForUser(user, key, { seed }, store);
const calledForward: Open = async (store, user, seed) => {
  await wearMask(true, PLAYER, { character: "you", maskId: VAHI, confirmPackLoss: true }, store);
  return openTimePackForUser(user, { seed }, store);
};
const starter: Open = (store, _, seed) => openTutorialCommonsOnlyPack(true, PLAYER, { seed }, store);

const seeds = Array.from({ length: 40 }, (_, i) => `s${i}`);

/** What each seed's pack holds, with or without favorites. */
async function packs(open: Open, picks: string[], options?: Parameters<typeof shopkeeper>[0]) {
  const all: OpenResult["masks"][] = [];
  for (const seed of seeds) {
    const store = await shopkeeper(options);
    await store.saveFavoriteMasks(PLAYER, PACK, picks);
    all.push((await open(store, await store.getOrCreateUser(true, PLAYER), seed)).masks);
  }
  return all;
}
const ids = (all: OpenResult["masks"][]) => all.map((masks) => masks.map((m) => m.mask_id));
const others = (all: OpenResult["masks"][]) =>
  all.reduce<string[]>(
    (list, masks) => [
      ...list,
      ...masks
        .filter((m) => !m.is_new && m.rarity !== "MYTHIC" && ![HUNA, HAU].includes(m.mask_id))
        .map((m) => m.mask_id),
    ],
    [],
  );

describe("favorites in a pack", () => {
  it.each([
    ["an ordinary pack", ordinary],
    ["a pack called forward", calledForward],
    ["the crab's plain pack", gift("level:7:5")],
    ["the crab's better pack", gift("level:1:2")],
  ])("are looked for in %s", async (_, open) => {
    expect(others(await packs(open, []))).not.toEqual([]);
    expect(others(await packs(open, [HUNA, HAU]))).toEqual([]);
  });

  it("count while the memory is saved but its scene isn't over", async () => {
    expect(others(await packs(gift("level:7:5"), [HUNA, HAU], { seen: false }))).toEqual([]);
  });

  it("leave a new mask alone", async () => {
    const all = await packs(ordinary, [HUNA, HAU], { without: "12" });
    expect(others(all)).toEqual([]);
    expect(all.some((masks) => masks.some((m) => m.mask_id === "12" && m.is_new))).toBe(true);
  });

  it("rest while nobody wears a Ruru or a Kaukau", async () => {
    const options = { searching: false };
    expect(ids(await packs(ordinary, [HUNA, HAU], options))).toEqual(
      ids(await packs(ordinary, [], options)),
    );
  });

  it("keep the certain Rare of the crab's better pack", async () => {
    for (const masks of await packs(gift("level:1:2"), [HUNA, HAU])) {
      expect(masks[1].rarity).not.toBe("COMMON");
    }
  });

  it.each([
    ["a region's pack", gift("ally:tahu")],
    ["the starter pack", starter],
  ])("change nothing in %s", async (_, open) => {
    expect(ids(await packs(open, [HUNA, HAU]))).toEqual(ids(await packs(open, [])));
  });

  it("don't change a pack that was looked into before", async () => {
    const answer = async (action: LookChoice["action"]) => {
      const store = await shopkeeper();
      await store.saveWaitingLook(PLAYER, PACK, ["8", "3"]);
      await saveFavorites(true, PLAYER, PICKED, store);
      const user = await store.getOrCreateUser(true, PLAYER);
      const choice = { action, mask_ids: ["8", "3"] };
      return opened(await openPackForUser(user, PACK, { seed: "s", canLook: true, choice }, store));
    };
    expect(ids([(await answer("keep")).masks])).toEqual([["8", "3"]]);
    expect(others([(await answer("swap")).masks])).toEqual([]);
  });
});

describe("what the page learns", () => {
  it("is nothing until the memory has been seen", async () => {
    for (const options of [{ memory: false }, { seen: false }]) {
      const store = await shopkeeper(options);
      const read = vi.spyOn(store, "getFavoriteMasks");
      expect((await mePayload(true, PLAYER, store)).favorites).toBeNull();
      expect(read).not.toHaveBeenCalled();
    }
  });

  it("is which masks they are, and never a chance", async () => {
    const store = await shopkeeper();
    expect((await mePayload(true, PLAYER, store)).favorites).toEqual(NO_FAVORITES);
    await saveFavorites(true, PLAYER, PICKED, store);
    const me = await mePayload(true, PLAYER, store);
    expect(me.favorites).toEqual(PICKED);
    expect(JSON.stringify(me)).not.toMatch(/chance|lift/);
  });
});
