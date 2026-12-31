import { wearable } from "../company/rules";
import { COLOR_BUFF_CAP, LOCAL_COLOR_CHANCE, LOCAL_PAIR_BASE, LOCAL_PAIR_LIMIT } from "../constants";
import { masks as maskDefs } from "../staticData";
import type { CharacterId, OwnedMask, Rarity } from "../types";
import type { LocalRarity, Region } from "./regions";

/** Where a pack is found, and whether that village was finished before it was opened. */
export interface Visit {
  region: Region;
  finished: boolean;
}

/** The masks never found in a region's color, by id and in the order of the catalogue. */
export type Missing = Record<LocalRarity, string[]>;

export function missingIn({ allies }: Region, masks: OwnedMask[]): Missing {
  const missing = (rarity: LocalRarity, resident: CharacterId) => {
    const found = wearable(resident, masks).map(({ mask_id }) => mask_id);
    return maskDefs
      .filter((def) => def.base_rarity === rarity && !found.includes(def.mask_id))
      .map(({ mask_id }) => mask_id);
  };
  return { COMMON: missing("COMMON", allies.turaga.id), RARE: missing("RARE", allies.toa.id) };
}

export function isFinished({ COMMON, RARE }: Missing): boolean {
  return COMMON.length === 0 && RARE.length === 0;
}

/**
 * What a duplicate of a finished village's own two masks gives, in any color. Null if the
 * usual amount counts.
 */
export function localWorth(maskId: string, bonus: number, visit?: Visit): number | null {
  if (!visit?.finished || !visit.region.pair.includes(maskId)) return null;
  // Rounded like the usual amount, see openMasks.
  return Math.min(Math.round(LOCAL_PAIR_BASE * (1 + bonus) + 1e-9), LOCAL_PAIR_LIMIT);
}

/** The chance that a mask comes in its region's color. Gray has the rest. */
export function localColorChance(colorVariants: number): number {
  return Math.min(LOCAL_COLOR_CHANCE * (1 + colorVariants / COLOR_BUFF_CAP), 1);
}

/** The region's color or gray. Null for a Mythic, which has its own, without asking for a number. */
export function localColor(
  { colors }: Region,
  rarity: Rarity,
  colorVariants: number,
  rand: () => number,
): string | null {
  if (rarity === "MYTHIC") return null;
  return rand() < localColorChance(colorVariants) ? colors[rarity] : "standard";
}
