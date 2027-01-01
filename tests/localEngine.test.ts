import { describe, expect, it, vi } from "vitest";
import { companyPowers } from "../lib/buffs";
import { wearMask } from "../lib/company/wear";
import { seededRandom } from "../lib/draw";
import {
  openGiftForUser,
  openPackForUser,
  openTimePackForUser,
  openTutorialCommonsOnlyPack,
} from "../lib/engine";
import { pickLocalMasks } from "../lib/exploration/pick";
import { regionOf } from "../lib/exploration/regions";
import { favoriteLift, readFavorites } from "../lib/favorites";
import { friendPackKey } from "../lib/friends/packs";
import { isLook } from "../lib/packs/look";
import type { GameStore } from "../lib/store/gameStore";
import type { WaitingLook } from "../lib/store/memoryStore";
import { syncStory } from "../lib/story/sync";
import type { DrawResultItem, EventRow, LookAction, OpenResult, PackAnswer, UserMask } from "../lib/types";
import { villager } from "./explorers";
import { PACK, PLAYER, owned, playerWith, storedPacks } from "./fakePlayer";

// Certain here, so a hidden color that could turn up can't just miss.
vi.mock("../lib/constants", async (original) => ({
  ...(await original<typeof import("../lib/constants")>()),
  HIDDEN_COLOR_CHANCE: { onepu: 1, jaller: 1, maku: 1 },
}));
const logged = vi.hoisted(() => [] as unknown[]);
vi.mock("../lib/logger", () => {
  const keep = (...args: unknown[]) => void logged.push(args);
  return { log: { debug: keep, info: keep, warn: keep, error: keep } };
});

const [HAU, KAUKAU, MIRU, AKAKU, HUNA, RAU] = ["1", "2", "3", "5", "7", "8"];
const [MAHIKI, KOMAU, MATATU, VAHI] = ["9", "10", "12", "13"];
const LOCAL = { COMMON: "perriwinkle", RARE: "blue" };
const seeds = (count: number) => Array.from({ length: count }, (_, i) => `s${i}`);
const colorsOf = (masks: DrawResultItem[], id: string) =>
  masks.filter((m) => m.mask_id === id).map((m) => m.color);

interface Setup {
  masks?: UserMask[];
  region?: string | null;
  /** The two columns of a waiting look, as a version from before exploring can leave them. */
  row?: WaitingLook;
  pity?: number;
  wear?: string;
}

/** Three packs, one use of Vahi, and nobody in a mask but you, so there are no powers. */
async function player({ masks = villager("ga"), region = "ga", row, pity = 0, wear = VAHI }: Setup = {}) {
  const gold = owned(VAHI, { unlocked_colors: ["gold"], equipped_color: "gold" });
  // Copies, as opening a pack changes the masks it's given.
  const mine = [...masks, gold].map((mask) => ({ ...mask, unlocked_colors: [...mask.unlocked_colors] }));
  const store = await playerWith(mine, 3, [{ id: "1", from: "Lena" }], row);
  await syncStory(PLAYER, store);
  for (const { character } of await store.getCompany(PLAYER)) {
    await store.saveCompanyMember(PLAYER, { character, worn: null });
  }
  await wearMask(true, PLAYER, { character: "you", maskId: wear, confirmPackLoss: true }, store);
  const progress = (await store.getUserPackProgress(PLAYER, PACK))!;
  await store.upsertUserPackProgress({ ...progress, pity_counter: pity });
  if (region !== null) await store.saveExploring(PLAYER, PACK, region);
  return store;
}

async function ask(store: GameStore, opts: Parameters<typeof openPackForUser>[2]): Promise<PackAnswer> {
  return openPackForUser(await store.getOrCreateUser(true, PLAYER), PACK, opts, store);
}
function opened(answer: PackAnswer): OpenResult {
  if (isLook(answer)) throw new Error("expected an opened pack, got a look");
  return answer;
}
type Open = (store: GameStore, seed: string) => Promise<OpenResult>;
const stored: Open = async (store, seed) => opened(await ask(store, { seed }));
const calledForward: Open = async (store, seed) =>
  openTimePackForUser(await store.getOrCreateUser(true, PLAYER), { seed }, store);
const gift = (key: string): Open => async (store, seed) =>
  openGiftForUser(await store.getOrCreateUser(true, PLAYER), key, { seed }, store);
const choose = async (store: GameStore, action: LookAction, seed: string) =>
  opened(
    await ask(store, {
      seed,
      canLook: true,
      choice: { action, mask_ids: await store.getWaitingLook(PLAYER, PACK) },
    }),
  );
const keep: Open = (store, seed) => choose(store, "keep", seed);

describe.each([
  ["a stored pack", stored],
  ["a pack called forward", calledForward],
] as [string, Open][])("%s", (_, open) => {
  it("comes in the region's colors or gray", async () => {
    const seen: Record<string, string[]> = { COMMON: [], RARE: [], MYTHIC: [] };
    for (const seed of seeds(300)) {
      // Colors from elsewhere, and a few masks not found at all.
      const store = await player({
        masks: [owned(HAU, { unlocked_colors: ["red"] }), owned(HUNA), ...villager("ga").slice(8)],
      });
      (await open(store, seed)).masks.forEach(({ rarity, color }) => seen[rarity].push(color));
    }
    const kinds = (rarity: string) => Array.from(new Set(seen[rarity])).sort();
    expect(kinds("COMMON")).toEqual(["perriwinkle", "standard"]);
    expect(kinds("RARE")).toEqual(["blue", "standard"]);
    expect(kinds("MYTHIC").filter((color) => color !== "gold")).toEqual([]);
  });

  it.each([
    ["after going back to the whole island", null],
    ["in a region this version doesn't know", "a-newer-region"],
  ])("is an ordinary one %s", async (_name, key) => {
    for (const seed of seeds(60)) {
      const traveler = await player({ masks: villager("ga", [MIRU]) });
      await traveler.saveExploring(PLAYER, PACK, key);
      const other = await player({ masks: villager("ga", [MIRU]), region: null });
      expect(await open(traveler, seed)).toEqual(await open(other, seed));
      expect(await traveler.getExploring(PLAYER, PACK)).toBe(key);
    }
  });

  it("gives the pair's larger amount from the pack after the one that finishes the village", async () => {
    const kaukau = (result: OpenResult) => result.masks.find((m) => m.mask_id === KAUKAU);
    // A Rare is due, so it can be the Kaukau, and the second mask can be the missing Mahiki.
    for (const seed of seeds(1_000)) {
      const store = await player({ masks: villager("ga", [MAHIKI]), pity: 20 });
      const first = await open(store, seed);
      if (!kaukau(first) || !colorsOf(first.masks, MAHIKI).includes(LOCAL.COMMON)) continue;
      expect(kaukau(first)!.essence_awarded).toBe(100);

      for (const next of seeds(1_000)) {
        const masks = (await store.getUserMasks(PLAYER)).filter((m) => m.mask_id !== VAHI);
        const second = await open(await player({ masks, pity: 20 }), next);
        if (!kaukau(second)) continue;
        expect(kaukau(second)!.essence_awarded).toBe(200);
        return;
      }
    }
    throw new Error("no seed finishes the village");
  });

  it("still brings a Rare or better once that's due, and starts counting again", async () => {
    for (const seed of seeds(60)) {
      const { masks, pity_counter } = await open(await player({ pity: 20 }), seed);
      expect(masks[0].rarity).not.toBe("COMMON");
      expect(pity_counter).toBe(0);
    }
  });

  it("notes where it was found, and only while exploring", async () => {
    const payloads = async (region: string | null) => {
      const store = await player({ region });
      const events: EventRow[] = [];
      const noting: GameStore = { ...store, appendEvent: async (event) => void events.push(event) };
      await open(noting, "s0");
      return events.filter(({ type }) => type === "pack_open").map(({ payload }) => payload);
    };
    expect(await payloads("ga")).toEqual([expect.objectContaining({ exploring: "ga" })]);
    (await payloads(null)).concat(await payloads("a-newer-region")).forEach((payload) =>
      expect(payload).not.toHaveProperty("exploring"),
    );
  });

  it("clears promises that were left without a look, so a later look can't have them", async () => {
    // What a version from before exploring leaves when it opens a pack that was looked into.
    for (const region of ["ga", null]) {
      const row: WaitingLook = { maskIds: [], colors: ["7:perriwinkle", "3:blue"] };
      const store = await player({ masks: villager("ga", [MIRU]), region, row });
      await open(store, "s0");
      expect(row).toEqual({ maskIds: [], colors: [] });
      // The same version looks into the next one, and finds the same two.
      row.maskIds = [HUNA, MIRU];
      expect(await store.getPromisedColors(PLAYER, PACK)).toEqual([null, null]);
    }
  });
});

describe.each([
  ["a stored pack", stored, false],
  ["the pack a look is swapped for", (store, seed) => choose(store, "swap", seed), true],
  ["a pack called forward", calledForward, false],
] as [string, Open, boolean][])("%s", (_, open, looked) => {
  /** Opens one, and draws the same one by the rules, from the same seed and the same moment. */
  async function drawn(setup: Setup, seed: string, prepare: (store: GameStore) => Promise<void> = async () => {}) {
    const store = await player(setup);
    await prepare(store);
    if (looked) await store.saveWaitingLook(PLAYER, PACK, [HUNA, MIRU], [null, "blue"]);
    const masks = await store.getUserMasks(PLAYER);
    const company = await store.getCompany(PLAYER);
    const found = pickLocalMasks(
      ["normal", "normal"],
      companyPowers(company, masks),
      masks,
      seededRandom(seed),
      regionOf("ga")!,
      {
        favorites: readFavorites(await store.getFavoriteMasks(PLAYER, PACK)),
        lift: favoriteLift(company, masks),
      },
    );
    return { found, opened: (await open(store, seed)).masks };
  }
  const ids = (masks: { mask_id: string }[]) => masks.map((m) => m.mask_id);

  it("gives the region's color to every mask its search found", async () => {
    let searched = 0;
    for (const seed of seeds(80)) {
      const { found, opened: masks } = await drawn({ masks: villager("ga", [MIRU, HUNA, RAU]) }, seed);
      expect(ids(masks)).toEqual(ids(found.map(({ mask }) => mask)));
      found.forEach(({ promised }, i) => {
        if (promised === null) return;
        searched += 1;
        expect(masks[i].color).toBe(promised);
      });
    }
    // Without the promise each would be gray half of the time.
    expect(searched).toBeGreaterThan(20);
  });

  it("uses the favorites, Rarity odds and Discovery of the company", async () => {
    // Two types were never found, so Discovery has something to find.
    const masks = villager("ga", [MAHIKI])
      .filter((m) => m.mask_id !== HAU && m.mask_id !== MATATU)
      .map((m) => ({ ...m, level: m.mask_id === KOMAU ? 10 : 5 }));
    const prepare = async (store: GameStore) => {
      await store.saveCompanyMember(PLAYER, { character: "gali", worn: { mask_id: KAUKAU, color: "blue" } });
      await store.saveCompanyMember(PLAYER, { character: "nokama", worn: { mask_id: KOMAU, color: "perriwinkle" } });
      await store.saveFavoriteMasks(PLAYER, PACK, [HUNA, MIRU]);
    };
    for (const seed of seeds(200)) {
      const { found, opened: opening } = await drawn({ masks }, seed, prepare);
      expect(ids(opening)).toEqual(ids(found.map(({ mask }) => mask)));
    }
  });

  it("is found where the player is once it has the lock, not where they were when they asked", async () => {
    const colors: string[] = [];
    for (const seed of seeds(40)) {
      const store = await player();
      if (looked) await store.saveWaitingLook(PLAYER, PACK, [HUNA, MIRU]);
      // Another tab had the lock, and traveled.
      const waited: GameStore = {
        ...store,
        async lockUserPackProgress(userId, packId) {
          await store.saveExploring(PLAYER, PACK, "ta");
          return store.lockUserPackProgress(userId, packId);
        },
      };
      const { masks } = await open(waited, seed);
      colors.push(...masks.filter((m) => m.rarity !== "MYTHIC").map((m) => m.color));
    }
    const { COMMON, RARE } = regionOf("ta")!.colors;
    expect(Array.from(new Set(colors)).sort()).toEqual([COMMON, RARE, "standard"].sort());
  });
});

describe("a pack that isn't found while exploring", () => {
  it.each([
    ["the starter pack", (store, seed) => openTutorialCommonsOnlyPack(true, PLAYER, { seed }, store)],
    ["the crab's pack", gift("level:7:5")],
    ["the crab's better pack", gift("level:1:2")],
    ["a region's pack", gift("ally:gali")],
    ["a friend's pack", gift(friendPackKey("1"))],
  ] as [string, Open][])("%s is the same with a destination", async (_, open) => {
    const masks = villager("ga", [MIRU]).map((mask) => ({ ...mask, level: mask.mask_id === HAU ? 2 : 5 }));
    for (const seed of seeds(40)) {
      const row: WaitingLook = { maskIds: [HUNA, MIRU], colors: ["7:", "3:blue"] };
      const exploring = await player({ masks, row });
      expect(await open(exploring, seed)).toEqual(await open(await player({ masks, region: null }), seed));
      // And what waits is left alone.
      expect(row).toEqual({ maskIds: [HUNA, MIRU], colors: ["7:", "3:blue"] });
    }
  });
});

describe("a look while exploring", () => {
  it("saves a promise, and says nothing about it", async () => {
    // The Huna is missing too. Found by itself and not by the search, it's promised nothing.
    const masks = villager("ga", [MIRU, HUNA]).map((m) => (m.mask_id === AKAKU ? { ...m, level: 5 } : m));
    logged.length = 0;
    for (const seed of seeds(1_000)) {
      const store = await player({ masks, wear: AKAKU, pity: 20 });
      const answer = await ask(store, { seed, canLook: true });
      if (!isLook(answer)) continue;
      const promised = await store.getPromisedColors(PLAYER, PACK);
      const at = (id: string) => answer.look.masks.findIndex((m) => m.mask_id === id);
      if (at(HUNA) < 0 || promised[at(HUNA)] !== null || !promised.includes(LOCAL.RARE)) continue;

      expect(promised[at(MIRU)]).toBe(LOCAL.RARE);
      expect(Object.keys(answer)).toEqual(["look"]);
      expect(Object.keys(answer.look).sort()).toEqual(["by", "masks"]);
      answer.look.masks.forEach((mask) =>
        expect(Object.keys(mask).sort()).toEqual([
          "colors_to_find", "level", "mask_id", "missing_color", "name", "rarity",
        ]),
      );
      // Promised or not, a missing color is called missing.
      expect(answer.look.masks[at(MIRU)].missing_color).toBe(LOCAL.RARE);
      expect(answer.look.masks[at(HUNA)].missing_color).toBe(LOCAL.COMMON);
      // Asked for again, it's the same, and what it says of the Miru doesn't depend on the promise.
      expect(await ask(store, { seed: "again", canLook: true })).toEqual(answer);
      await store.saveWaitingLook(PLAYER, PACK, await store.getWaitingLook(PLAYER, PACK));
      expect(await ask(store, { seed: "again", canLook: true })).toEqual(answer);
      // Apart from what's missing, which is about what was found, no color is named.
      const others = answer.look.masks.map((mask) => ({ ...mask, missing_color: null }));
      expect(JSON.stringify([others, logged])).not.toMatch(/blue|perriwinkle|promise/);
      return;
    }
    throw new Error("no look promises anything");
  });

  it("says a color is missing only where they explore, and as things are when it's asked", async () => {
    const missing = async (store: GameStore) => {
      const answer = await ask(store, { seed: "s0", canLook: true });
      if (!isLook(answer)) throw new Error("no look came");
      return answer.look.masks.map((mask) => mask.missing_color);
    };
    const masks = villager("ga", [MIRU]);
    const local = await player({ masks });
    await local.saveWaitingLook(PLAYER, PACK, [HUNA, MIRU], [null, LOCAL.RARE]);
    expect(await missing(local)).toEqual([null, LOCAL.RARE]);
    const miru = (await local.getUserMask(PLAYER, MIRU))!;
    await local.upsertUserMask({ ...miru, unlocked_colors: [...miru.unlocked_colors, LOCAL.RARE] });
    expect(await missing(local)).toEqual([null, null]);

    const island = await player({ masks, region: null });
    await island.saveWaitingLook(PLAYER, PACK, [HUNA, MIRU]);
    expect(await missing(island)).toEqual([undefined, undefined]);
  });

  it("is settled when it opens, so a village finished meanwhile counts", async () => {
    const store = await player({ masks: villager("ga", [MAHIKI]) });
    await store.saveWaitingLook(PLAYER, PACK, [KAUKAU, RAU], [null, null]);
    // As a gift can bring it.
    const mahiki = (await store.getUserMask(PLAYER, MAHIKI))!;
    await store.upsertUserMask({ ...mahiki, unlocked_colors: ["standard", LOCAL.COMMON] });
    expect((await keep(store, "s0")).masks.map((m) => m.essence_awarded)).toEqual([200, 200]);
  });
});

describe("keeping a look", () => {
  const LOOK = [HUNA, MIRU];
  const waiting = async (promised?: (string | null)[], setup: Setup = {}) => {
    const store = await player({ masks: villager("ga", [MIRU]), ...setup });
    await store.saveWaitingLook(PLAYER, PACK, LOOK, promised);
    return store;
  };
  /** The colors 50 kept Mirus came in. */
  const mirus = async (make: () => Promise<GameStore>, open: Open = keep) => {
    const all: string[] = [];
    for (const seed of seeds(50)) all.push(...colorsOf((await open(await make(), seed)).masks, MIRU));
    expect(all).toHaveLength(50);
    return Array.from(new Set(all)).sort();
  };

  it("gives the promised color every time, without any Color variants", async () => {
    expect(await mirus(() => waiting([null, "blue"]))).toEqual(["blue"]);
  });

  it("gives it to a page that can't show looks", async () => {
    expect(await mirus(() => waiting([null, "blue"]), stored)).toEqual(["blue"]);
  });

  it.each([null, "ta", "a-newer-region"])("gives it wherever the player is by then (%s)", async (region) => {
    expect(await mirus(() => waiting([null, "blue"], { region }))).toEqual(["blue"]);
  });

  it("gives it though it was found meanwhile", async () => {
    const store = await waiting([null, "blue"], { masks: villager("ga") });
    const [, miru] = (await keep(store, "s0")).masks;
    expect(miru).toMatchObject({ mask_id: MIRU, color: "blue", was_color_new: false });
  });

  it("rolls for a mask that was drawn directly", async () => {
    expect(await mirus(() => waiting([null, null]))).toEqual(["blue", "standard"]);
  });

  it("rolls for a look saved without promises", async () => {
    expect(await mirus(() => waiting())).toEqual(["blue", "standard"]);
  });

  it("rolls when the promises were made for another look", async () => {
    const make = () =>
      player({
        masks: villager("ga", [MIRU]),
        row: { maskIds: [HUNA, MIRU], colors: ["9:perriwinkle", "3:blue"] },
      });
    expect(await mirus(make)).toEqual(["blue", "standard"]);
  });

  it("can still bring a hidden color where nothing is promised", async () => {
    const store = await waiting([null, "blue"]);
    await store.addStoryEntries(PLAYER, ["memory:footprints"], new Date());
    await store.markStorySeen(PLAYER, ["memory:footprints", "ally:gali"], new Date());
    expect((await keep(store, "s0")).masks.map((m) => m.color)).toEqual(["blue", "blue"]);
    expect((await store.getCompany(PLAYER)).map((m) => m.character)).toContain("maku");
  });

  it("leaves nothing waiting", async () => {
    const row: WaitingLook = { maskIds: LOOK, colors: ["7:", "3:blue"] };
    const store = await player({ row });
    await keep(store, "s0");
    expect(row).toEqual({ maskIds: [], colors: [] });
    expect(await storedPacks(store)).toBe(2);
  });
});

describe("swapping a look", () => {
  it("opens another pack from the region, and leaves nothing of the first", async () => {
    let other = 0;
    const colors: string[] = [];
    for (const seed of seeds(60)) {
      const row: WaitingLook = { maskIds: [HUNA, MIRU], colors: ["7:perriwinkle", "3:blue"] };
      const store = await player({ masks: villager("ga", [HUNA, MIRU]), row });
      const { masks } = await choose(store, "swap", seed);
      if (masks.map((m) => m.mask_id).join() !== `${HUNA},${MIRU}`) other += 1;
      colors.push(...masks.filter((m) => m.rarity !== "MYTHIC").map((m) => m.color));
      expect(row).toEqual({ maskIds: [], colors: [] });
    }
    expect(other).toBeGreaterThan(50);
    expect(Array.from(new Set(colors)).sort()).toEqual(["blue", "perriwinkle", "standard"]);
  });
});

describe("calling time forward while a look waits", () => {
  it("brings local colors, and leaves the look and its promises alone", async () => {
    for (const seed of seeds(60)) {
      const row: WaitingLook = { maskIds: [HUNA, MIRU], colors: ["7:", "3:blue"] };
      const { masks } = await calledForward(await player({ row }), seed);
      masks.forEach(({ rarity, color }) =>
        expect(rarity === "MYTHIC" ? ["gold"] : [LOCAL[rarity], "standard"]).toContain(color),
      );
      expect(row).toEqual({ maskIds: [HUNA, MIRU], colors: ["7:", "3:blue"] });
    }
  });
});
