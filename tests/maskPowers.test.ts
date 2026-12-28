import { describe, it, expect } from "vitest";
import {
  computeMaskBuffValue,
  formatBuffValue,
  getBuffDescription,
  hasPower,
  protodermisToNextLevel,
} from "../lib/clientConstants";
import {
  COLOR_BUFF_CAP,
  LEVEL_BASE,
  MAX_LEVEL_BY_RARITY,
  PACK_CD_CAP,
  PACK_LUCK_CAP,
} from "../lib/constants";
import { BUFF_LABELS } from "../lib/labels";
import { masks } from "../lib/staticData";

const maskById = (id: string) => {
  const mask = masks.find((m) => m.mask_id === id);
  if (!mask) throw new Error(`mask ${id} missing`);
  return mask;
};

describe("masks with unbuilt powers", () => {
  it("says it has no power yet", () => {
    expect(formatBuffValue("FRIEND_BONUS", 0.5)).toBe("No power yet");
    expect(formatBuffValue("FRIEND_BONUS", 0)).toBe("No power yet");
  });

  it("explains what is missing", () => {
    expect(getBuffDescription("FRIEND_BONUS")).toBe(
      "Friend bonuses aren't available yet, so equipping this mask does nothing for now.",
    );
  });

  it("does not promise the powers in mask descriptions", () => {
    // Vahi (13) is the Mythic friend-bonus mask.
    expect(maskById("13").description).toBe(
      "The Legendary Mask of Time. Its power isn't available yet.",
    );
  });

  it("still formats working powers", () => {
    expect(formatBuffValue("PROTODERMIS", 0.1)).toBe("+10.0% protodermis");
  });
});

describe("the Akaku's X-ray", () => {
  it("says how many packs it sees into, up to the engine's limit", () => {
    expect(hasPower("INSPECTION")).toBe(true);
    expect(formatBuffValue("INSPECTION", 0.1)).toBe("Sees into 10% of packs");
    expect(formatBuffValue("INSPECTION", 0.05)).toBe("Sees into 5% of packs");
    expect(formatBuffValue("INSPECTION", 0.9)).toBe("Sees into 50% of packs");
  });

  it("is named and explained", () => {
    expect(BUFF_LABELS.INSPECTION).toBe("X-ray");
    expect(getBuffDescription("INSPECTION")).toBe(
      "Sometimes shows the masks in a pack before you open it, and lets you swap that pack once",
    );
    expect(maskById("5").description).toBe(
      "Great Mask of X-Ray Vision, showing what some packs hold.",
    );
  });
});

describe("buff values match the engine", () => {
  it("takes the wearer's share, and is at full strength without one", () => {
    expect(computeMaskBuffValue(0.02, 3, 0.5)).toBeCloseTo(0.03);
    expect(computeMaskBuffValue(0.02, 3)).toBeCloseTo(0.06);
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

  it("shows half a pack of storage, as the company's halves add up", () => {
    expect(formatBuffValue("PACK_STACKING", 1)).toBe("+1 pack storage");
    expect(formatBuffValue("PACK_STACKING", computeMaskBuffValue(1, 1, 0.5))).toBe(
      "+0.5 pack storage",
    );
    expect(formatBuffValue("PACK_STACKING", 25)).toBe("+10 pack storage");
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
