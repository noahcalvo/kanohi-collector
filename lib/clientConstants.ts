// Client-safe constants that can be imported in browser code
// These are re-exported from constants.ts to avoid pulling in server-only dependencies

import {
  COLOR_BUFF_CAP,
  LEVEL_BASE,
  MAX_LEVEL_BY_RARITY,
  PACK_CD_CAP,
  PACK_LUCK_CAP,
  PACK_UNITS_PER_PACK,
  PACK_UNIT_SECONDS,
  SLOT_BUFF_MULTIPLIER,
} from "./constants";
import type { BuffType, EquipSlot, Rarity } from "./types";

export { PACK_NOT_READY, PACK_UNITS_PER_PACK } from "./constants";

// Pack cooldown constants (client-safe subset)
export const TOTAL_PACK_COOLDOWN_SECONDS = PACK_UNIT_SECONDS * PACK_UNITS_PER_PACK;

// Protodermis a mask needs for its next level, or null once it can't go higher
export function protodermisToNextLevel(level: number, rarity: Rarity): number | null {
  return level < MAX_LEVEL_BY_RARITY[rarity] ? LEVEL_BASE * level : null;
}

// How strong a mask's buff is in the slot it occupies
export function buffPercent(slot: EquipSlot): string {
  const multiplier = SLOT_BUFF_MULTIPLIER[slot];
  return multiplier > 0 ? `${multiplier * 100}% power` : "";
}

// Compute the actual buff value for a mask. An unequipped mask shows what it
// would give worn by the Toa.
export function computeMaskBuffValue(
  buffBaseValue: number,
  level: number,
  slot: EquipSlot = "NONE",
): number {
  const multiplier = slot === "NONE" ? SLOT_BUFF_MULTIPLIER.TOA : SLOT_BUFF_MULTIPLIER[slot];
  return buffBaseValue * level * multiplier;
}

// Buffs whose power is planned but not built yet. They must not promise an effect.
// todo: implement pack inspection (INSPECTION) and friend bonus (FRIEND_BONUS)
const UNBUILT_BUFF_TYPES: readonly BuffType[] = ["INSPECTION", "FRIEND_BONUS"];

// Format buff value as percentage or time reduction
export function formatBuffValue(
  buffType: BuffType,
  value: number,
): string {
  if (UNBUILT_BUFF_TYPES.includes(buffType)) return "No power yet";
  if (value === 0) return "No effect";

  switch (buffType) {
    case "RARITY_ODDS":
      return `+${(Math.min(value, PACK_LUCK_CAP) * 100).toFixed(1)}% rare rarity boost`;
    case "CD_REDUCTION": {
      // The engine divides pack time by (1 + bonus).
      const bonus = Math.min(value, PACK_CD_CAP);
      const secondsSaved =
        TOTAL_PACK_COOLDOWN_SECONDS - TOTAL_PACK_COOLDOWN_SECONDS / (1 + bonus);
      const hoursSaved = secondsSaved / 3600;
      if (hoursSaved >= 1) {
        return `-${hoursSaved.toFixed(1)}h cooldown`;
      }
      return `-${(secondsSaved / 60).toFixed(0)}m cooldown`;
    }
    case "PROTODERMIS":
      return `+${(value * 100).toFixed(1)}% protodermis`;
    case "DISCOVERY":
      return `+${(value * 100).toFixed(1)}% discovery`;
    case "COLOR_VARIANTS":
      return `+${(Math.min(value, COLOR_BUFF_CAP) * 100).toFixed(0)}% color unlock`;
    case "PACK_STACKING":
      return Math.floor(value) > 0 ? `+${Math.floor(value)} pack storage` : "Level this mask to increase pack storage";
    case "VISUAL":
      return "Cosmetic only";
    default:
      return `+${(value * 100).toFixed(1)}%`;
  }
}

// Map buff types to user-friendly descriptions
export function getBuffDescription(buffType: BuffType): string {
  const buffDescriptions: Record<BuffType, string> = {
    RARITY_ODDS: "Increases chance of higher rarity masks in packs",
    CD_REDUCTION: "Reduces time required to earn pack units",
    PROTODERMIS: "Increases protodermis earned from duplicate masks",
    DISCOVERY: "Increases chance of discovering new masks you don't own",
    VISUAL: "Purely cosmetic - no gameplay buff",
    INSPECTION:
      "Pack inspection isn't available yet, so equipping this mask does nothing for now.",
    COLOR_VARIANTS: "Increases chance of unlocking new mask colors",
    FRIEND_BONUS:
      "Friend bonuses aren't available yet, so equipping this mask does nothing for now.",
    PACK_STACKING: "Enables accumulation of multiple packs",
  };
  return buffDescriptions[buffType] || "Unknown buff";
}
