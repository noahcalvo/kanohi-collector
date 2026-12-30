import { describe, expect, it } from "vitest";
import { beforeGain } from "../lib/levelGain";

const pull = (over: Partial<Parameters<typeof beforeGain>[0]> = {}) => ({
  rarity: "COMMON" as const,
  essence_awarded: 100,
  essence_remaining: 300,
  level_before: 1,
  level_after: 1,
  ...over,
});

describe("beforeGain", () => {
  it("takes the award back off within a level", () => {
    expect(beforeGain(pull())).toEqual({ level: 1, protodermis: 200 });
  });

  it("puts back what a level up cost", () => {
    // 450 of 500, +100: level 2 with 50 left over.
    expect(beforeGain(pull({ essence_remaining: 50, level_after: 2 }))).toEqual({
      level: 1,
      protodermis: 450,
    });
  });

  it("puts back every level crossed", () => {
    // 400 of 500, +1200: 500 for level 2, 1000 for level 3, 100 left over.
    expect(
      beforeGain(pull({ essence_awarded: 1200, essence_remaining: 100, level_after: 3 })),
    ).toEqual({ level: 1, protodermis: 400 });
  });

  it.each([["RARE", 300], ["MYTHIC", 400]] as const)(
    "reconstructs the %s progress bar before leveling",
    (rarity, cost) => {
      expect(beforeGain(pull({ rarity, essence_remaining: 25, level_after: 2 }))).toEqual({
        level: 1, protodermis: cost - 75,
      });
    },
  );

  it("is null when the pull gave no protodermis", () => {
    expect(beforeGain(pull({ essence_awarded: 0 }))).toBeNull();
  });
});
