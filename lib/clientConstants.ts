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
  POWER_LIMITS,
  TIME_RETURNS_HOURS,
} from "./constants";
import { FAVORITE_POWER } from "./favoriteWords";
import type { BuffType, Rarity } from "./types";

export {
  LOOK_GONE,
  LOOK_GONE_LINE,
  NO_GIFT,
  NO_TIME,
  PACK_NOT_READY,
  PACK_UNITS_PER_PACK,
} from "./constants";

// Pack cooldown constants (client-safe subset)
export const TOTAL_PACK_COOLDOWN_SECONDS = PACK_UNIT_SECONDS * PACK_UNITS_PER_PACK;

// Protodermis a mask needs for its next level, or null once it can't go higher
export function protodermisToNextLevel(level: number, rarity: Rarity): number | null {
  return level < MAX_LEVEL_BY_RARITY[rarity] ? LEVEL_BASE * level : null;
}

// What a mask gives. Without a share it's at full power.
export function computeMaskBuffValue(
  buffBaseValue: number,
  level: number,
  share: 1 | 0.5 = 1,
): number {
  return buffBaseValue * level * share;
}

export function hasPower(buffType: BuffType): boolean {
  return buffType !== "VISUAL";
}

/** A power in words. `value` comes from maskValue in favorites.ts, which knows `hasFavorites` too. */
export function formatBuffValue(buffType: BuffType, value: number, hasFavorites = false): string {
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
      if (hasFavorites) return `+${Math.round(value * 100)}% favorites`;
      return `+${(value * 100).toFixed(1)}% discovery`;
    case "COLOR_VARIANTS":
      return `+${(Math.min(value, COLOR_BUFF_CAP) * 100).toFixed(0)}% color unlock`;
    case "PACK_STACKING":
      // Whole packs are what counts, but two halves in the company make one.
      return `+${Math.min(value, POWER_LIMITS.PACK_STACKING!)} pack storage`;
    case "INSPECTION":
      return `Sees into ${(Math.min(value, POWER_LIMITS.INSPECTION!) * 100).toFixed(0)}% of packs`;
    case "TIME":
      return `${value} extra pack${value === 1 ? "" : "s"} every ${TIME_RETURNS_HOURS} hours`;
    case "VISUAL":
      return "Cosmetic only";
    default:
      return `+${(value * 100).toFixed(1)}%`;
  }
}

/** A power to two decimals, for a line with a companion in it: "+0.01 packs" or "+10.01%". */
export function toTheHundredth(buff: BuffType, value: number): string {
  return buff === "PACK_STACKING"
    ? `+${value.toFixed(2)} packs`
    : `+${(value * 100).toFixed(2)}%`;
}

/**
 * What a companion's mask gives. It's next to nothing, and it's written to two decimals
 * because the game means it.
 */
export function companionPowerLine(buff: BuffType, value: number): string {
  const amount = toTheHundredth(buff, value);
  switch (buff) {
    case "PACK_STACKING":
      return `Room for ${amount}`;
    case "RARITY_ODDS":
      return `${amount} rarity odds`;
    case "COLOR_VARIANTS":
      return `${amount} color variants`;
    default:
      return amount;
  }
}

// Map buff types to user-friendly descriptions
export function getBuffDescription(buffType: BuffType, hasFavorites = false): string {
  if (hasFavorites && buffType === "DISCOVERY") return FAVORITE_POWER.description;
  const buffDescriptions: Record<BuffType, string> = {
    RARITY_ODDS: "Increases chance of higher rarity masks in packs",
    CD_REDUCTION: "Reduces time required to earn pack units",
    PROTODERMIS: "Increases protodermis earned from duplicate masks",
    DISCOVERY: "Increases chance of discovering new masks you don't own",
    VISUAL: "Purely cosmetic - no gameplay buff",
    INSPECTION:
      "Sometimes shows the masks in a pack before you open it, and lets you swap that pack once",
    COLOR_VARIANTS: "Increases chance of unlocking new mask colors",
    TIME: "Lets you call time forward on Home, which opens a pack right away",
    PACK_STACKING: "Enables accumulation of multiple packs",
  };
  return buffDescriptions[buffType] || "Unknown buff";
}
