import { LEVEL_BASE_BY_RARITY, MAX_LEVEL_BY_RARITY } from "./constants";
import type { DrawResultItem, Rarity, UserMask } from "./types";

/** Shared by draws, saved progress, the Chronicle and the progress bar. */
export function protodermisToNextLevel(level: number, rarity: Rarity): number | null {
  return level < MAX_LEVEL_BY_RARITY[rarity] ? LEVEL_BASE_BY_RARITY[rarity] * level : null;
}

/** Spend only the cost of each level. Return the original mask if nothing changed. */
export function applyLeveling(mask: UserMask, rarity: Rarity): UserMask {
  let { level, essence } = mask;
  let cost = protodermisToNextLevel(level, rarity);
  while (cost !== null && essence >= cost) {
    essence -= cost;
    level += 1;
    cost = protodermisToNextLevel(level, rarity);
  }
  return level === mask.level ? mask : { ...mask, level, essence };
}

/** Where a mask's level stood before this pull, or null if the pull added nothing to it. */
export function beforeGain(
  item: Pick<
    DrawResultItem,
    "rarity" | "essence_awarded" | "essence_remaining" | "level_before" | "level_after"
  >,
): { level: number; protodermis: number } | null {
  if (item.essence_awarded <= 0) return null;

  let protodermis = item.essence_remaining - item.essence_awarded;
  for (let level = item.level_before; level < item.level_after; level += 1) {
    protodermis += protodermisToNextLevel(level, item.rarity) ?? 0;
  }
  return { level: item.level_before, protodermis: Math.max(protodermis, 0) };
}
