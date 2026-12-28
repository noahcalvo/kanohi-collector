import { LEVEL_BASE } from "./constants";
import type { DrawResultItem } from "./types";

/** Where a mask's level stood before this pull, or null if the pull added nothing to it. */
export function beforeGain(
  item: Pick<
    DrawResultItem,
    "essence_awarded" | "essence_remaining" | "level_before" | "level_after"
  >,
): { level: number; protodermis: number } | null {
  if (item.essence_awarded <= 0) return null;

  let protodermis = item.essence_remaining - item.essence_awarded;
  for (let level = item.level_before; level < item.level_after; level += 1) {
    protodermis += LEVEL_BASE * level;
  }
  return { level: item.level_before, protodermis: Math.max(protodermis, 0) };
}
