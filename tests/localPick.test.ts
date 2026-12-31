import { describe, expect, it } from "vitest";
import { noBuffs } from "../lib/buffs";
import { seededRandom, type Odds, type Search } from "../lib/draw";
import { pickLocalMasks } from "../lib/exploration/pick";
import { regionOf } from "../lib/exploration/regions";
import type { UserMask } from "../lib/types";
import { villager } from "./explorers";
import { owned } from "./fakePlayer";
import { tape } from "./tape";

const ga = regionOf("ga")!;
const VAHI = "13";

const rare = (id: string, lift = 3.8): Search => ({ favorites: { common: null, rare: id }, lift });

/** Picks a pack in Ga-Wahi, as "id color" for each mask. All of the numbers must be used, and no more. */
function run(
  numbers: number[],
  masks: UserMask[],
  { odds = ["normal"], discovery = 0, rarity_odds = 0, search }: {
    odds?: Odds[];
    discovery?: number;
    rarity_odds?: number;
    search?: Search;
  } = {},
): string[] {
  const { rand, left } = tape(...numbers);
  const found = pickLocalMasks(odds, { ...noBuffs(), discovery, rarity_odds }, masks, rand, ga, search);
  expect(left).toEqual([]);
  return found.map(({ mask, promised }) => `${mask.name} ${promised}`);
}

// All six Rares are owned, and `without` aren't blue yet. 0.03 is a Rare.
// Of six owned masks, 0.1 is Hau, 0.25 Kaukau and 0.45 Miru.
describe("the masks of a pack found in a region", () => {
  it.each<[string, string[], number[], string, Search?]>([
    ["turns a repeat into the missing one", ["3"], [0.03, 0.25, 0.49, 0.5], "Miru blue"],
    ["keeps the repeat when the search fails", ["3"], [0.03, 0.25, 0.5], "Kaukau null"],
    ["promises nothing for a direct draw", ["3"], [0.03, 0.45], "Miru null"],
    ["doesn't search a finished rarity", [], [0.03, 0.25], "Kaukau null"],
    ["lets a favorite among the repeats win", ["3"], [0.03, 0.1, 0.9, 0], "Kaukau null", rare("2")],
    ["never lets a favorite replace a find outside its group", ["3"], [0.03, 0.1, 0.4, 0.5], "Miru blue", rare("2")],
    ["never lets a missing favorite replace a repeat after a failed search", ["3"], [0.03, 0.1, 0.9], "Hau null", rare("3")],
    ["never lets a favorite they have replace a direct draw", ["3", "5"], [0.03, 0.45], "Miru null", rare("2")],
    ["lets a favorite among several missing win", ["3", "5"], [0.03, 0.1, 0.4, 0.1, 0], "Akaku blue", rare("5")],
    ["still rolls the color of a direct draw that becomes the favorite", ["3", "5"], [0.03, 0.45, 0], "Akaku null", rare("5")],
    ["asks for nothing more when the favorite is all that's missing", ["3"], [0.03, 0.1, 0.4, 0.5], "Miru blue", rare("3")],
    ["has its usual favorite once finished: 76% of repeats, so 80% in all", [], [0.03, 0.1, 0.75], "Kaukau null", rare("2")],
    ["and no more than that", [], [0.03, 0.1, 0.77], "Hau null", rare("2")],
    ["gives no weight to a favorite nobody looks for", [], [0.03, 0.1], "Hau null", rare("2", 0)],
  ])("%s", (_, without, numbers, expected, search) => {
    expect(run(numbers, villager("ga", without), { search })).toEqual([expected]);
  });

  it("can find the same one twice", () => {
    const numbers = [0.03, 0.25, 0.4, 0.5, 0.03, 0.1, 0.4, 0.5];
    expect(run(numbers, villager("ga", ["3"]), { odds: ["normal", "normal"] })).toEqual(["Miru blue", "Miru blue"]);
  });

  it("leaves Vahi alone", () => {
    const masks = [...villager("ga", ["3"]), owned(VAHI, { unlocked_colors: ["gold"] })];
    expect(run([0.004, 0.5], masks, { discovery: 0.5 })).toEqual(["Vahi null"]);
  });

  it("promises a Common in the Turaga's color", () => {
    // 0.5 is a Common. Then Huna, a search, and Rau.
    expect(run([0.5, 0.1, 0.4, 0.5], villager("ga", ["8"]))).toEqual(["Rau perriwinkle"]);
  });

  it("only turns a Common into a Common", () => {
    expect(run([0.5, 0.1, 0.4, 0.5], villager("ga", ["3", "8"]))).toEqual(["Rau perriwinkle"]);
    // With the Common side done, a missing Rare doesn't change it.
    expect(run([0.5, 0.1], villager("ga", ["3"]))).toEqual(["Huna null"]);
  });

  it("uses the company's Rarity odds", () => {
    // 0.08 is past the usual 5.5%, and within the doubled 11%.
    expect(run([0.08, 0.1], villager("ga"))).toEqual(["Huna null"]);
    expect(run([0.08, 0.1], villager("ga"), { rarity_odds: 1 })).toEqual(["Hau null"]);
  });

  it("still starts with a Rare or Vahi when one is due", () => {
    for (let i = 0; i < 500; i += 1) {
      const masks = villager("ga", ["3", "8"]);
      const [first] = pickLocalMasks(["rare-or-better", "normal"], noBuffs(), masks, seededRandom(`s${i}`), ga);
      expect(first.mask.base_rarity).not.toBe("COMMON");
    }
  });
});

describe("Discovery in a region", () => {
  // The proposal's own test: it makes no difference once all six are known.
  it.each<[string, string[], Search?]>([
    ["blue Miru missing", ["3"]],
    ["blue Miru missing and only a Common favorite", ["3"], { favorites: { common: "8", rare: null }, lift: 3.8 }],
    ["all six found", []],
  ])("draws the same Rares with none and all of it: %s", (_, without, search) => {
    const draw = (discovery: number, seed: string) =>
      pickLocalMasks(["rare"], { ...noBuffs(), discovery }, villager("ga", without), seededRandom(seed), ga, search);
    for (let i = 0; i < 500; i += 1) expect(draw(0.5, `s${i}`)).toEqual(draw(0, `s${i}`));
  });

  it("still rerolls while a type has never been seen, and keeps a new one", () => {
    // No Miru at all. 0.05 draws Hau, Discovery hits, and Miru is found: a direct draw.
    const masks = villager("ga").filter((m) => m.mask_id !== "3");
    expect(run([0.03, 0.05, 0.4, 0.5], masks, { discovery: 0.5 })).toEqual(["Miru null"]);
  });

  it("rerolls as often as the company's Discovery says", () => {
    const masks = villager("ga").filter((m) => m.mask_id !== "3");
    expect(run([0.03, 0.05, 0.24, 0.5], masks, { discovery: 0.25 })).toEqual(["Miru null"]);
    // Discovery misses, and so does the search.
    expect(run([0.03, 0.05, 0.25, 0.9], masks, { discovery: 0.25 })).toEqual(["Hau null"]);
  });

  it("stops once the pack's first mask was the last unseen type, which can still be searched for", () => {
    const masks = villager("ga").filter((m) => m.mask_id !== "3");
    const numbers = [0.4, 0.1, 0.4, 0.5];
    expect(run(numbers, masks, { odds: ["rare", "rare"], discovery: 0.5 })).toEqual(["Miru null", "Miru blue"]);
  });

  it("doesn't come again after a search, which prefers a type never seen", () => {
    // Miru only in gray, and no Akaku. Hau, Discovery misses, the search hits.
    const masks = villager("ga", ["3"]).filter((m) => m.mask_id !== "5");
    expect(run([0.03, 0.05, 0.9, 0.4, 0.16], masks, { discovery: 0.5 })).toEqual(["Miru blue"]);
    expect(run([0.03, 0.05, 0.9, 0.4, 0.17], masks, { discovery: 0.5 })).toEqual(["Akaku blue"]);
  });
});

it("finds the last missing Rare in 58.3% of Rares, and 41.7% by searching", () => {
  const masks = villager("ga", ["3"]);
  const count = 60_000;
  let miru = 0;
  let promised = 0;
  for (let i = 0; i < count; i += 1) {
    const [found] = pickLocalMasks(["rare"], noBuffs(), masks, seededRandom(`s${i}`), ga);
    if (found.mask.mask_id === "3") miru += 1;
    if (found.promised !== null) promised += 1;
  }
  // 1/6 + 5/6 × 1/2, and 5/6 × 1/2.
  expect(Math.abs(miru / count - 7 / 12)).toBeLessThan(0.01);
  expect(Math.abs(promised / count - 5 / 12)).toBeLessThan(0.01);
});
