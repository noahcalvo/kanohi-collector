import { describe, expect, it } from "vitest";
import { noBuffs } from "../lib/buffs";
import { openMasks, pickMasks, seededRandom, type Odds } from "../lib/draw";
import { openPack } from "../lib/engine";
import {
  NO_FAVORITES,
  favoriteChance,
  favoriteIds,
  favoriteLift,
  favoriteOf,
  favoriteShare,
  readFavorites,
  type Favorites,
} from "../lib/favorites";
import { buildOpenResultReplay } from "../lib/packs/replay";
import { masks as maskDefs } from "../lib/staticData";
import { allyFor } from "../lib/story/milestones";
import type { CharacterId, CompanyMember, UserMask } from "../lib/types";
import { PACK, PLAYER, owned, playerWith } from "./fakePlayer";

const COMMONS = ["7", "8", "9", "10", "11", "12"];
const RARES = ["1", "2", "3", "4", "5", "6"];
const ALL_BUT_ONE = COMMONS.slice(0, 5);
const MAHIKI: Favorites = { common: "9", rare: null };

const YES = 0;
const NO = 0.99;

const wears = (character: CharacterId, mask_id: string, color: string): CompanyMember => ({
  character,
  worn: { mask_id, color },
});

/** Random numbers in this order. Asking for one more is an error. */
function tape(...values: number[]) {
  const left = [...values];
  const rand = () => {
    const next = left.shift();
    if (next === undefined) throw new Error("Drew more often than expected");
    return next;
  };
  return { rand, left };
}

/** Opens Commons, which need no number for their rarity. All of the numbers must be used. */
function pick(
  ownedIds: string[],
  discovery: number,
  numbers: number[],
  favorites: Favorites,
  lift: number,
  count = 1,
): string[] {
  const { rand, left } = tape(...numbers);
  const odds = Array.from({ length: count }, (): Odds => "common");
  const masks = ownedIds.map((id) => owned(id));
  const powers = { ...noBuffs(), discovery };
  const found = pickMasks(odds, powers, masks, rand, undefined, { favorites, lift });
  expect(left).toEqual([]);
  return found.map((mask) => mask.mask_id);
}

describe("how much more often a favorite comes", () => {
  // Noah's numbers, for a rarity of six.
  it.each([
    [0, 0.1667],
    [2 / 3, 0.2778],
    [4 / 3, 0.3889],
    [2, 0.5],
    [10 / 3, 0.7222],
    [1 / 4, 0.2083],
    [1 / 2, 0.25],
    [3 / 4, 0.2917],
    [2.5, 0.5833],
    [3.8, 0.8],
    [6, 0.8],
  ])("gives a lift of %f a share of %f", (lift, share) => {
    expect(favoriteShare(lift, 6)).toBeCloseTo(share, 3);
  });

  it("tries just often enough to give that share", () => {
    expect(favoriteChance(0, 6)).toBe(0);
    expect(favoriteChance(2, 6)).toBeCloseTo(0.4);
    expect(favoriteChance(6, 6)).toBeCloseTo(0.76);
  });
});

describe("who looks for favorites", () => {
  const gali = wears("gali", "2", "blue");
  const you = wears("you", "2", "standard");
  const whenua = wears("whenua", "11", "dark gray");

  it("counts a worn Kaukau's level at full or half power", () => {
    // Gali gives her own mask's full power. You give half without Vahi.
    const kaukau = owned("2", { level: 3 });
    expect(favoriteLift([gali], [kaukau])).toBeCloseTo(2);
    expect(favoriteLift([you], [kaukau])).toBeCloseTo(1);
    expect(favoriteLift([you], [kaukau, owned("13")])).toBeCloseTo(2);
  });

  it("counts a worn Ruru's level too, and adds everyone up", () => {
    const masks = [owned("2", { level: 3 }), owned("11", { level: 4 })];
    const alone = favoriteLift([whenua], masks);
    expect(alone).toBeCloseTo(0.5);
    expect(favoriteLift([gali, you, whenua], masks)).toBeCloseTo(3 + alone);
  });

  it("has no limit of its own", () => {
    const masks = [owned("2", { level: 5 }), owned("11", { level: 10 }), owned("13")];
    expect(favoriteLift([gali, you, wears("you", "11", "standard")], masks)).toBeGreaterThan(3.8);
  });

  it("is nobody without a Kaukau or Ruru on", () => {
    expect(favoriteLift([], [])).toBe(0);
    expect(favoriteLift([{ character: "you", worn: null }], [owned("2")])).toBe(0);
    expect(favoriteLift([wears("tahu", "1", "red")], [owned("1", { level: 5 }), owned("2")])).toBe(0);
  });
});

describe("a saved choice", () => {
  it("skips what can't be a favorite, and takes the first of each rarity", () => {
    expect(readFavorites([])).toEqual(NO_FAVORITES);
    expect(readFavorites(["13", "gone", "9", "7", "1"])).toEqual({ common: "9", rare: "1" });
  });

  it("goes back to ids, Common first", () => {
    expect(favoriteIds(NO_FAVORITES)).toEqual([]);
    expect(favoriteIds({ common: null, rare: "1" })).toEqual(["1"]);
    expect(favoriteIds({ common: "9", rare: "1" })).toEqual(["9", "1"]);
  });

  it("has nothing to say about Mythics", () => {
    const both = { common: "9", rare: "1" };
    expect((["COMMON", "RARE", "MYTHIC"] as const).map((r) => favoriteOf(both, r))).toEqual(["9", "1", null]);
  });
});

describe("a favorite in a pack", () => {
  // The first mask, then the favorite's try. No Discovery, so nothing is asked for in between.
  it("takes the place of a duplicate", () => {
    expect(pick(COMMONS, 0, [0, YES], MAHIKI, 2)).toEqual(["9"]);
    expect(pick(COMMONS, 0, [0, 0.399], MAHIKI, 2)).toEqual(["9"]);
  });

  it("leaves it when the chance misses", () => {
    expect(pick(COMMONS, 0, [0, NO], MAHIKI, 2)).toEqual(["7"]);
    expect(pick(COMMONS, 0, [0, 0.401], MAHIKI, 2)).toEqual(["7"]);
  });

  it("asks for nothing when the favorite came anyway", () => {
    expect(pick(COMMONS, 0, [0], { common: "7", rare: null }, 2)).toEqual(["7"]);
  });

  it("never replaces a new mask", () => {
    expect(pick(ALL_BUT_ONE, 0, [0.9], MAHIKI, 2)).toEqual(["12"]);
  });

  it("rests when nobody searches", () => {
    expect(pick(COMMONS, 0, [0], MAHIKI, 0)).toEqual(["7"]);
  });

  it("asks for nothing in a rarity without a favorite", () => {
    expect(pick(COMMONS, 0, [0], { common: null, rare: "1" }, 2)).toEqual(["7"]);
  });

  it("comes after Discovery, which looks for a new one first", () => {
    expect(pick(ALL_BUT_ONE, 0.5, [0.05, YES, 0.9], MAHIKI, 2)).toEqual(["12"]);
    expect(pick(ALL_BUT_ONE, 0.5, [0.05, NO, YES], MAHIKI, 2)).toEqual(["9"]);
  });

  it("counts a mask found earlier in the pack as owned", () => {
    expect(pick(ALL_BUT_ONE, 0, [0.9, 0.9, YES], MAHIKI, 2, 2)).toEqual(["12", "9"]);
  });

  it("is never looked for in a region's pack", () => {
    const masks = RARES.map((id) => owned(id));
    const search = { favorites: { common: null, rare: "1" }, lift: 1000 };
    for (let i = 0; i < 50; i += 1) {
      const [without, withIt] = [undefined, search].map((s) =>
        pickMasks(["common", "rare"], noBuffs(), masks, seededRandom(`a${i}`), allyFor("ally:tahu"), s),
      );
      expect(withIt).toEqual(without);
    }
  });
});

describe("over many packs", () => {
  const everything = [...COMMONS, ...RARES].map((id) => owned(id));
  const draw = (odds: Odds, times: number, lift: number) => {
    const search = { favorites: { common: "9", rare: "1" }, lift };
    const all = Array.from({ length: times }, () => odds);
    return pickMasks(all, noBuffs(), everything, seededRandom("favorites"), undefined, search);
  };
  const part = <T,>(list: T[], is: (item: T) => boolean) => list.filter(is).length / list.length;

  it.each([
    [2, 0.5],
    [6, 0.8],
  ])("a lift of %d makes the favorite %f of its rarity", (lift, share) => {
    const found = part(draw("common", 60_000, lift), (mask) => mask.mask_id === "9");
    expect(Math.abs(found - share)).toBeLessThan(0.01);
  });

  it("leaves the odds of a Rare alone", () => {
    const rares = part(draw("normal", 200_000, 6), (mask) => mask.base_rarity === "RARE");
    expect(Math.abs(rares - 0.05)).toBeLessThan(0.003);
  });
});

describe("a favorite at its highest level", () => {
  const HUNA = "7";
  const RAU = "8";
  const full = owned(HUNA, { level: 10, essence: 40 });
  /** The Huna is full, the Rau at level 2, and the other Commons at level 3. */
  const commons = (rau: Partial<UserMask> = {}, others: Partial<UserMask> = {}) =>
    COMMONS.map((id) => {
      if (id === HUNA) return full;
      return owned(id, id === RAU ? { level: 2, ...rau } : { level: 3, ...others });
    });

  /** Opens these masks one after another, always gray. */
  async function open(
    inside: string[],
    masks: UserMask[],
    favorites: Favorites | undefined = { common: HUNA, rare: null },
  ) {
    const store = await playerWith(masks);
    const results = await openMasks(store, {
      userId: PLAYER,
      masks: await store.getUserMasks(PLAYER),
      powers: noBuffs(),
      inside: inside.map((id) => maskDefs.find((m) => m.mask_id === id)!),
      rand: () => 0,
      favorites,
    });
    const now = async (id: string) => {
      const { level, essence, owned_count } = (await store.getUserMask(PLAYER, id))!;
      return { level, essence, owned_count };
    };
    return { results, now };
  }

  it("passes its protodermis to the lowest level of its rarity, and keeps what it had", async () => {
    const { results, now } = await open([HUNA], [...commons(), owned("1")]);
    expect(results[0]).toMatchObject({
      mask_id: HUNA,
      essence_awarded: 0,
      essence_remaining: 40,
      final_essence_remaining: 40,
      level_after: 10,
      passed_to: { mask_id: RAU, name: "Rau" },
    });
    expect(await now(HUNA)).toEqual({ level: 10, essence: 40, owned_count: 2 });
    // The Rau isn't found again by this.
    expect(await now(RAU)).toEqual({ level: 2, essence: 100, owned_count: 1 });
  });

  it("chooses the least protodermis among equal levels, then the order of the catalogue", async () => {
    const least = await open([HUNA], commons({ level: 3, essence: 200 }, { essence: 200 }).map((m) =>
      m.mask_id === "11" ? { ...m, essence: 100 } : m,
    ));
    expect(least.results[0].passed_to?.name).toBe("Ruru");
    // 9 comes before 10, though not as words.
    const equal = await open([HUNA], commons({ level: 4 }));
    expect(equal.results[0].passed_to?.name).toBe("Mahiki");
  });

  it("raises the other mask's level", async () => {
    const { now } = await open([HUNA], commons({ essence: 950 }));
    expect(await now(RAU)).toEqual({ level: 3, essence: 50, owned_count: 1 });
  });

  it.each([[0.5, 150], [3, 400]])("passes on the full award with a %s bonus", async (bonus, award) => {
    const store = await playerWith(commons());
    await openMasks(store, {
      userId: PLAYER,
      masks: await store.getUserMasks(PLAYER),
      powers: { ...noBuffs(), protodermis: bonus },
      inside: [maskDefs.find((m) => m.mask_id === HUNA)!],
      rand: () => 0,
      favorites: { common: HUNA, rare: null },
    });
    expect((await store.getUserMask(PLAYER, RAU))?.essence).toBe(award);
  });

  it("keeps it all when nobody of its rarity can use it", async () => {
    const { results, now } = await open([HUNA], commons({ level: 10 }, { level: 10 }));
    expect(results[0]).toMatchObject({ essence_awarded: 100 });
    expect(results[0]).not.toHaveProperty("passed_to");
    expect(await now(HUNA)).toEqual({ level: 10, essence: 140, owned_count: 2 });
  });

  it.each([
    ["a favorite that can still grow", { common: RAU, rare: null }, RAU],
    ["a full mask that isn't one", { common: RAU, rare: null }, HUNA],
    ["a full mask without favorites", undefined, HUNA],
  ])("changes nothing for %s", async (_, favorites, inside) => {
    const { results, now } = await open([inside], commons(), favorites ?? NO_FAVORITES);
    const before = commons().find((m) => m.mask_id === inside)!;
    expect(results[0].essence_awarded).toBe(100);
    expect(results[0]).not.toHaveProperty("passed_to");
    expect(await now(inside)).toEqual({
      level: before.level,
      essence: before.essence + 100,
      owned_count: 2,
    });
  });

  it("adds up with the other mask in the same pack, whichever comes first", async () => {
    for (const inside of [
      [HUNA, RAU],
      [RAU, HUNA],
    ]) {
      const { results, now } = await open(inside, commons({ essence: 850 }));
      expect(await now(RAU)).toEqual({ level: 3, essence: 50, owned_count: 2 });
      const rau = results.find((item) => item.mask_id === RAU)!;
      expect(rau).toMatchObject({
        essence_awarded: 100,
        final_level_after: 3,
        final_essence_remaining: 50,
      });
      expect(results.find((item) => item.mask_id === HUNA)!.passed_to?.name).toBe("Rau");
    }
  });

  it("shows the same masks without that line when the pack is sent twice", async () => {
    const { results } = await open([HUNA, "9"], commons());
    const again = buildOpenResultReplay(
      results.map((m, idx) => ({
        idx,
        maskId: m.mask_id,
        rarity: m.rarity,
        color: m.color,
        isNew: m.is_new,
        wasColorNew: m.was_color_new,
        essenceAwarded: m.essence_awarded,
        essenceRemaining: m.essence_remaining,
        finalEssenceRemaining: m.final_essence_remaining,
        levelBefore: m.level_before,
        levelAfter: m.level_after,
        finalLevelAfter: m.final_level_after,
        unlockedColors: m.unlocked_colors,
      })),
      0,
    ).masks;
    const [{ passed_to, ...huna }, mahiki] = results;
    expect(passed_to?.name).toBe("Rau");
    expect(again).toEqual([huna, mahiki]);
  });

  it.each([
    ["while someone searches", true],
    ["while nobody does", false],
  ])("does so in a real pack %s, and a level it brings is written down", async (_, searching) => {
    const masks = [
      ...commons({ level: 4, essence: 1990 }, { level: 5 }),
      ...RARES.map((id) => owned(id, id === "2" && searching ? { unlocked_colors: ["blue"], level: 5 } : {})),
    ];
    for (let seed = 0; seed < 40; seed += 1) {
      const store = await playerWith(masks);
      await store.saveFavoriteMasks(PLAYER, PACK, [HUNA]);
      const { masks: found } = await openPack(true, PLAYER, PACK, { seed: `full-${seed}` }, store);
      const huna = found.find((m) => m.mask_id === HUNA);
      // A Rau of its own would raise it before the Huna comes.
      if (!huna || found.some((m) => m.mask_id === RAU)) continue;
      expect(huna.passed_to).toEqual({ mask_id: RAU, name: "Rau" });
      expect((await store.getUserMask(PLAYER, RAU))?.level).toBe(5);
      const written = (await store.getStoryEntries(PLAYER)).map((entry) => entry.key);
      expect(written).toContain("level:8:5");
      return;
    }
    throw new Error("No Huna in any of these packs");
  });
});
