import { describe, expect, it } from "vitest";
import { REGIONS, canExplore, regionOf } from "../lib/exploration/regions";
import { isFinished, localColor, localColorChance, missingIn } from "../lib/exploration/rules";
import { ALLIES } from "../lib/story/milestones";
import { villager } from "./explorers";
import { owned } from "./fakePlayer";

const COMMONS = ["7", "8", "9", "10", "11", "12"];
const RARES = ["1", "2", "3", "4", "5", "6"];

describe("the regions", () => {
  it("pairs each region with its colors and its two original masks", () => {
    expect(REGIONS.map(({ key, colors, pair }) => [key, colors.COMMON, colors.RARE, ...pair])).toEqual([
      ["ta", "orange", "red", "7", "1"],
      ["ga", "perriwinkle", "blue", "8", "2"],
      ["le", "lime", "green", "9", "3"],
      ["po", "tan", "brown", "10", "4"],
      ["ko", "light gray", "white", "12", "5"],
      ["onu", "dark gray", "black", "11", "6"],
    ]);
  });

  it("opens with the sixth alliance, not the fifth", () => {
    const keys = ALLIES.map(({ key }) => ({ key }));
    expect(canExplore(keys.slice(0, 5))).toBe(false);
    expect(canExplore(keys)).toBe(true);
  });

  it("needs six different alliances, whatever else has happened", () => {
    const five = ALLIES.slice(0, 5).map(({ key }) => ({ key }));
    expect(canExplore([...five, five[0], { key: "light" }, { key: "account" }])).toBe(false);
  });

  it("treats a region from a newer version as none", () => {
    expect([regionOf("mangaia"), regionOf(null), regionOf(undefined)]).toEqual([null, null, null]);
  });
});

describe("what's missing in a region", () => {
  it("counts a mask as missing until it's found in the region's own color", () => {
    const ga = regionOf("ga")!;
    expect(missingIn(ga, villager("ga", ["3", "8"]))).toEqual({ COMMON: ["8"], RARE: ["3"] });
    expect(isFinished(missingIn(ga, villager("ga")))).toBe(true);
    expect(missingIn(ga, [])).toEqual({ COMMON: COMMONS, RARE: RARES });
  });

  it("isn't finished with only one side done", () => {
    const ga = regionOf("ga")!;
    expect(isFinished(missingIn(ga, villager("ga", ["8"])))).toBe(false);
    expect(isFinished(missingIn(ga, villager("ga", ["3"])))).toBe(false);
  });

  it("never takes gray, or the other region's gray, for Ko-Wahi's or Onu-Wahi's", () => {
    const all = (color: string) => COMMONS.map((id) => owned(id, { unlocked_colors: [color] }));
    expect(missingIn(regionOf("ko")!, all("standard")).COMMON).toHaveLength(6);
    expect(missingIn(regionOf("ko")!, all("dark gray")).COMMON).toHaveLength(6);
    expect(missingIn(regionOf("onu")!, all("light gray")).COMMON).toHaveLength(6);
  });

  it("doesn't count Vahi, a companion's color or what anyone wears", () => {
    const extra = [
      owned("13", { unlocked_colors: ["gold"] }),
      owned("7", { unlocked_colors: ["blue"], equipped_color: "perriwinkle" }),
    ];
    expect(missingIn(regionOf("ga")!, extra)).toEqual({ COMMON: COMMONS, RARE: RARES });
  });
});

describe("a region's color", () => {
  const ga = regionOf("ga")!;
  const never = () => {
    throw new Error("Asked for a number");
  };

  it.each([[0, 1 / 2], [0.5, 2 / 3], [1, 5 / 6], [1.5, 1]])("at +%d the local color has %d", (bonus, chance) => {
    expect(localColorChance(bonus)).toBeCloseTo(chance, 10);
  });

  it("is certain at the limit, and never more than certain", () => {
    expect(localColorChance(1.5)).toBe(1);
    expect(localColorChance(3)).toBe(1);
    expect(localColor(ga, "RARE", 1.5, () => 0.999999)).toBe("blue");
  });

  it("belongs to the rarity, and gray has the rest", () => {
    expect(localColor(ga, "COMMON", 0, () => 0.49)).toBe("perriwinkle");
    expect(localColor(ga, "RARE", 0, () => 0.49)).toBe("blue");
    expect(localColor(ga, "RARE", 0, () => 0.5)).toBe("standard");
  });

  it("is nothing for a Mythic, without a number", () => {
    expect(localColor(ga, "MYTHIC", 0, never)).toBeNull();
  });
});
