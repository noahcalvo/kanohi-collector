import { describe, it, expect } from "vitest";
import {
  buffPercent,
  computeMaskBuffValue,
  formatBuffValue,
  getBuffDescription,
  protodermisToNextLevel,
} from "../lib/clientConstants";
import {
  COLOR_BUFF_CAP,
  LEVEL_BASE,
  MAX_LEVEL_BY_RARITY,
  PACK_CD_CAP,
  PACK_LUCK_CAP,
} from "../lib/constants";
import { masks } from "../lib/staticData";

const maskById = (id: string) => {
  const mask = masks.find((m) => m.mask_id === id);
  if (!mask) throw new Error(`mask ${id} missing`);
  return mask;
};

describe("masks with unbuilt powers", () => {
  it.each(["INSPECTION", "FRIEND_BONUS"] as const)("%s says it has no power yet", (buff) => {
    expect(formatBuffValue(buff, 0.5)).toBe("No power yet");
    expect(formatBuffValue(buff, 0)).toBe("No power yet");
  });

  it("explains what is missing", () => {
    expect(getBuffDescription("INSPECTION")).toBe(
      "Pack inspection isn't available yet, so equipping this mask does nothing for now.",
    );
    expect(getBuffDescription("FRIEND_BONUS")).toBe(
      "Friend bonuses aren't available yet, so equipping this mask does nothing for now.",
    );
  });

  it("does not promise the powers in mask descriptions", () => {
    // Akaku (5) is a starter mask; Vahi (13) is the Mythic friend-bonus mask.
    expect(maskById("5").description).toBe(
      "Great Mask of X-Ray Vision. Its power isn't available yet.",
    );
    expect(maskById("13").description).toBe(
      "The Legendary Mask of Time. Its power isn't available yet.",
    );
  });

  it("still formats working powers", () => {
    expect(formatBuffValue("PROTODERMIS", 0.1)).toBe("+10.0% protodermis");
  });
});

describe("buff values match the engine", () => {
  it("halves a mask worn by the Turaga", () => {
    expect(computeMaskBuffValue(0.02, 1, "TURAGA")).toBe(0.01);
  });

  it("shows full strength for Toa and unequipped masks", () => {
    expect(computeMaskBuffValue(0.02, 1, "TOA")).toBe(0.02);
    expect(computeMaskBuffValue(0.02, 1, "NONE")).toBe(0.02);
    expect(computeMaskBuffValue(0.02, 1)).toBe(0.02);
  });

  it("labels each slot's strength", () => {
    expect(buffPercent("TOA")).toBe("100% power");
    expect(buffPercent("TURAGA")).toBe("50% power");
    expect(buffPercent("NONE")).toBe("");
  });

  it("computes cooldown saved as the engine divides pack time", () => {
    expect(formatBuffValue("CD_REDUCTION", 0.5)).toBe("-2.0h cooldown");
  });

  it("stops at the engine's caps", () => {
    expect(formatBuffValue("RARITY_ODDS", 0.5)).toBe(
      `+${(PACK_LUCK_CAP * 100).toFixed(1)}% rare rarity boost`,
    );
    expect(formatBuffValue("CD_REDUCTION", 5)).toBe(
      formatBuffValue("CD_REDUCTION", PACK_CD_CAP),
    );
    expect(formatBuffValue("COLOR_VARIANTS", 5)).toBe(
      `+${(COLOR_BUFF_CAP * 100).toFixed(0)}% color unlock`,
    );
  });

  it("asks for a level when the storage bonus rounds down to nothing", () => {
    expect(formatBuffValue("PACK_STACKING", 1)).toBe("+1 pack storage");
    expect(formatBuffValue("PACK_STACKING", computeMaskBuffValue(0.5, 1, "TURAGA"))).toBe(
      "Level this mask to increase pack storage",
    );
  });
});

describe("protodermisToNextLevel", () => {
  it("grows with the level", () => {
    expect(protodermisToNextLevel(1, "COMMON")).toBe(LEVEL_BASE);
    expect(protodermisToNextLevel(3, "RARE")).toBe(3 * LEVEL_BASE);
  });

  it.each(["COMMON", "RARE", "MYTHIC"] as const)("is null at the %s level cap", (rarity) => {
    const max = MAX_LEVEL_BY_RARITY[rarity];
    expect(protodermisToNextLevel(max - 1, rarity)).not.toBeNull();
    expect(protodermisToNextLevel(max, rarity)).toBeNull();
  });
});
