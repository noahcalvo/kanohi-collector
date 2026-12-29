import { describe, expect, it } from "vitest";
import { noBuffs } from "../lib/buffs";
import { openMasks, pickMasks, seededRandom, type Odds } from "../lib/draw";
import { getAvailableColors } from "../lib/maskColors";
import { masks as maskDefs } from "../lib/staticData";
import { allyFor } from "../lib/story/milestones";
import { PLAYER, owned, playerWith } from "./fakePlayer";

// The six Commons, in the order they're drawn from. A player here owns the first few.
const COMMONS = ["7", "8", "9", "10", "11", "12"];
const MISSING = "12";
const ALL_BUT_ONE = COMMONS.slice(0, 5);

const YES = 0;
const NO = 0.99;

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
function pick(ownedIds: string[], discovery: number, numbers: number[], count = 1): string[] {
  const { rand, left } = tape(...numbers);
  const odds = Array.from({ length: count }, (): Odds => "common");
  const found = pickMasks(odds, { ...noBuffs(), discovery }, ownedIds.map((id) => owned(id)), rand);
  expect(left).toEqual([]);
  return found.map((mask) => mask.mask_id);
}

describe("discovery", () => {
  it("keeps a mask the player doesn't own", () => {
    // Nothing is drawn after it, so nothing can replace it.
    expect(pick(ALL_BUT_ONE, 0.5, [0.9])).toEqual([MISSING]);
    expect(pick([], 0.5, [0.1])).toEqual(["7"]);
  });

  it("can turn a duplicate into a mask the player doesn't own, and stops there", () => {
    expect(pick(ALL_BUT_ONE, 0.5, [0.05, YES, 0.9])).toEqual([MISSING]);
    expect(pick(ALL_BUT_ONE, 0.5, [0.05, YES, 0.05, YES, 0.9])).toEqual([MISSING]);
  });

  it("keeps a duplicate when the reroll doesn't come", () => {
    expect(pick(ALL_BUT_ONE, 0.5, [0.05, NO])).toEqual(["7"]);
    expect(pick(ALL_BUT_ONE, 0.5, [0.05, YES, 0.05, NO])).toEqual(["8"]);
  });

  it("rerolls three times at most", () => {
    expect(pick(ALL_BUT_ONE, 0.5, [0.05, YES, 0.05, YES, 0.05, YES, 0.05])).toEqual(["8"]);
  });

  it("rerolls as often as the bonus says, up to half of the time", () => {
    expect(pick(ALL_BUT_ONE, 0.1, [0.05, 0.099, 0.9])).toEqual([MISSING]);
    expect(pick(ALL_BUT_ONE, 0.1, [0.05, 0.1])).toEqual(["7"]);
    expect(pick(ALL_BUT_ONE, 5, [0.05, 0.499, 0.9])).toEqual([MISSING]);
    expect(pick(ALL_BUT_ONE, 5, [0.05, 0.5])).toEqual(["7"]);
  });

  it("does nothing without a bonus", () => {
    expect(pick(ALL_BUT_ONE, 0, [0.05])).toEqual(["7"]);
    expect(pick(ALL_BUT_ONE, 0, [0.9])).toEqual([MISSING]);
  });

  it("favors no mask over another once they're all owned", () => {
    const middles = (count: number) => Array.from({ length: count }, (_, i) => (i + 0.5) / count);
    const found = middles(6).flatMap((first) =>
      middles(5).flatMap((second) => pick(COMMONS, 0.5, [first, YES, second, NO])),
    );
    COMMONS.forEach((id) => expect(found.filter((other) => other === id)).toHaveLength(5));
  });

  it("keeps the only mask of its rarity", () => {
    // Its rarity, the mask, and a reroll that has nothing else to find.
    const { rand, left } = tape(0.001, 0.5, YES);
    const found = pickMasks(["rare-or-better"], { ...noBuffs(), discovery: 0.5 }, [owned("13")], rand);
    expect(left).toEqual([]);
    expect(found.map((mask) => mask.mask_id)).toEqual(["13"]);
  });

  it("counts a mask found earlier in the pack as owned", () => {
    // The second one is the same mask again, so now it can be rerolled.
    expect(pick(ALL_BUT_ONE, 0.5, [0.9, 0.9, YES, 0.05, NO], 2)).toEqual([MISSING, "7"]);
  });

  it("never loses a new mask to a higher bonus", () => {
    for (let count = 0; count <= COMMONS.length; count += 1) {
      const mine = COMMONS.slice(0, count);
      for (let i = 0; i < 200; i += 1) {
        const isNew = [0, 0.1, 0.25, 0.5].map((discovery) => {
          const rand = seededRandom(`${count}-${i}`);
          const [mask] = pickMasks(["common"], { ...noBuffs(), discovery }, mine.map((id) => owned(id)), rand);
          return Number(!mine.includes(mask.mask_id));
        });
        // The same luck with more of the bonus finds a new mask whenever less of it did.
        expect(isNew, `${count} owned, seed ${i}`).toEqual([...isNew].sort());
      }
    }
  });

  it("stays within the rarity that was drawn", () => {
    const rares = ["1", "2", "3", "4", "5"];
    const mine = [...rares, ...ALL_BUT_ONE].map((id) => owned(id));
    for (let i = 0; i < 200; i += 1) {
      const [without, withIt] = [0, 0.5].map((discovery) =>
        pickMasks(["normal"], { ...noBuffs(), rarity_odds: 0.2, discovery }, mine, seededRandom(`r${i}`))[0],
      );
      expect(withIt.base_rarity).toBe(without.base_rarity);
    }
  });

  it("looks for new masks, not for new colors", () => {
    const def = maskDefs.find((mask) => mask.mask_id === "7")!;
    const everyColor = getAvailableColors(def.base_rarity, def.generation, def.original_color);
    const found = [[], everyColor].map((unlocked_colors) => {
      const mine = ALL_BUT_ONE.map((id) => owned(id, { unlocked_colors }));
      const { rand } = tape(0.05, YES, 0.9);
      return pickMasks(["common"], { ...noBuffs(), discovery: 0.5 }, mine, rand)[0].mask_id;
    });
    expect(found).toEqual([MISSING, MISSING]);
  });

  it("leaves the colors alone", async () => {
    const inside = maskDefs.filter((mask) => COMMONS.includes(mask.mask_id));
    const colors = await Promise.all(
      [0, 0.5].map(async (discovery) => {
        const results = await openMasks(await playerWith([]), {
          userId: PLAYER,
          masks: [],
          powers: { ...noBuffs(), discovery },
          inside,
          rand: seededRandom("colors"),
        });
        return results.map((result) => result.color);
      }),
    );
    expect(colors[1]).toEqual(colors[0]);
  });
});

describe("discovery in a region's pack", () => {
  it("never swaps the Rare for one its Toa already has", () => {
    // Tahu has three. The player owns the others too, in blue, so each can be rerolled.
    const mine = ["1", "2", "3", "4", "5", "6"].map((id) =>
      owned(id, { unlocked_colors: Number(id) <= 3 ? ["red"] : ["blue"] }),
    );
    const found = Array.from({ length: 300 }, (_, i) => {
      const powers = { ...noBuffs(), discovery: 0.5 };
      return pickMasks(["rare"], powers, mine, seededRandom(`a${i}`), allyFor("ally:tahu"))[0].mask_id;
    });
    expect(Array.from(new Set(found)).sort()).toEqual(["4", "5", "6"]);
  });
});
