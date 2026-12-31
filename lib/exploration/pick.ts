import { LOCAL_SEARCH_CHANCE } from "../constants";
import {
  discoveryReroll,
  favoriteInstead,
  sampleMask,
  sampleRarity,
  type Odds,
  type Search,
} from "../draw";
import { masks as maskDefs } from "../staticData";
import type { BuffTotals, Mask, UserMask } from "../types";
import type { Region } from "./regions";
import { missingIn } from "./rules";

/** A mask in a pack, with its color if a search settled it. Otherwise that comes when it's opened. */
export interface Found {
  mask: Mask;
  promised: string | null;
}

/**
 * Which masks a pack found in a region holds, one for each of the `odds`. A mask that has the
 * region's color already gets one chance to become one that doesn't. Each search looks at what
 * was missing before the pack, so both can find the same mask.
 */
export function pickLocalMasks(
  odds: Odds[],
  powers: BuffTotals,
  masks: UserMask[],
  rand: () => number,
  region: Region,
  search?: Search,
): Found[] {
  const missingIds = missingIn(region, masks);
  const ownedIds = new Set(masks.filter((m) => m.owned_count > 0).map((m) => m.mask_id));

  const pickOne = (chance: Odds): Found => {
    const rarity = sampleRarity(chance, powers.rarity_odds, rand);
    const all = maskDefs.filter((def) => def.base_rarity === rarity);
    const first = sampleMask(all, rand, ownedIds);
    // With every type known, Discovery has nothing to find, so it doesn't even ask for a number.
    const knowsAll = all.every((def) => ownedIds.has(def.mask_id));
    const drawn = knowsAll ? first : discoveryReroll(all, rand, powers.discovery, first, ownedIds);
    // Favorites only ever choose within the group the mask ended up in.
    const settle = (group: Mask[], mask: Mask, promised: string | null = null): Found => ({
      mask: favoriteInstead(group, rand, mask, ownedIds, search),
      promised,
    });

    if (rarity === "MYTHIC") return settle(all, drawn);
    const isMissing = (def: Mask) => missingIds[rarity].includes(def.mask_id);
    const missing = all.filter(isMissing);
    if (missing.length === 0) return settle(all, drawn);
    if (isMissing(drawn)) return settle(missing, drawn);
    if (rand() < LOCAL_SEARCH_CHANCE) {
      return settle(missing, sampleMask(missing, rand, ownedIds), region.colors[rarity]);
    }
    return settle(all.filter((def) => !isMissing(def)), drawn);
  };

  return odds.map((chance) => {
    const found = pickOne(chance);
    // By the next one, the player has this one.
    ownedIds.add(found.mask.mask_id);
    return found;
  });
}
