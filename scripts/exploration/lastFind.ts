import { PITY_THRESHOLD, RARITY_BASE_PROBS } from "../../lib/constants";
import { SEARCH_CHANCE, localChance, promotionChance, type Promotion } from "./rules";

const { COMMON, RARE, MYTHIC } = RARITY_BASE_PROBS;
const TYPES = 6;
/** Five of the six colors found: Gray weighs 0.6 and the last color 0.2, see sampleColor. */
const LAST_COLOR = 0.2 / (0.6 + 0.2);

/**
 * The proposal's "Pacing check", calculated: packs until the last Rare in a region's color,
 * with every type and all local Commons found, no powers and no pity saved up.
 */
export function packsToLastFind(rules: "current" | Promotion): { median: number; p90: number } {
  const hit =
    rules === "current"
      ? LAST_COLOR / TYPES
      : localChance(0) / TYPES + ((TYPES - 1) / TYPES) * SEARCH_CHANCE;
  const promoted = rules === "current" ? 0 : promotionChance(rules, 0);

  const miss = 1 - RARE * hit - COMMON * promoted;
  const bothCommon = (COMMON * (1 - promoted)) ** 2;
  const missWhenDue = 1 - (RARE / (RARE + MYTHIC)) * hit;

  let waiting: number[] = Array.from({ length: PITY_THRESHOLD + 1 }, (_, pity) => (pity === 0 ? 1 : 0));
  let median = 0;
  for (let pack = 1; ; pack += 1) {
    const next = waiting.map(() => 0);
    waiting.forEach((chance, pity) => {
      if (pity === PITY_THRESHOLD) {
        next[0] += chance * missWhenDue * miss;
        return;
      }
      next[pity + 1] += chance * bothCommon;
      next[0] += chance * (miss ** 2 - bothCommon);
    });
    waiting = next;
    const done = 1 - waiting.reduce((sum, chance) => sum + chance, 0);
    if (!median && done >= 0.5) median = pack;
    if (done >= 0.9) return { median, p90: pack };
  }
}
