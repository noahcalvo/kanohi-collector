import { wearable } from "../company/rules";
import { masks as maskDefs } from "../staticData";
import type { CharacterId, OwnedMask } from "../types";
import type { LocalRarity, Region } from "./regions";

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
