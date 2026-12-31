import { regionOf, type RegionKey } from "../lib/exploration/regions";
import { masks as maskDefs } from "../lib/staticData";
import type { UserMask } from "../lib/types";
import { owned } from "./fakePlayer";

/** Every Common and Rare, owned in a region's color, apart from the ids in `without`, which are gray. */
export function villager(key: RegionKey, without: string[] = []): UserMask[] {
  const { colors } = regionOf(key)!;
  return maskDefs.reduce<UserMask[]>((masks, { mask_id, base_rarity }) => {
    if (base_rarity === "MYTHIC") return masks;
    const color = without.includes(mask_id) ? "standard" : colors[base_rarity];
    return [...masks, owned(mask_id, { unlocked_colors: [color], equipped_color: color })];
  }, []);
}
