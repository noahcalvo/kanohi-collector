import { compareMaskIds } from "./maskOrder";
import type { CollectionMask, Mask, Rarity } from "./types";

export interface AlbumSlot {
  maskId: string;
  mask: CollectionMask | null; // null until the player has found it
}

export interface AlbumPage {
  rarity: Rarity;
  owned: number;
  slots: AlbumSlot[];
}

const PAGE_ORDER: readonly Rarity[] = ["MYTHIC", "RARE", "COMMON"];

/** One page per rarity, with a slot for every mask in the catalogue. */
export function buildAlbum(allMasks: Mask[], collection: CollectionMask[]): AlbumPage[] {
  const found = new Map(
    collection.filter((mask) => mask.owned_count > 0).map((mask) => [mask.mask_id, mask]),
  );

  return PAGE_ORDER.map((rarity) => {
    const slots = allMasks
      .filter((def) => def.base_rarity === rarity)
      .map((def) => ({ maskId: def.mask_id, mask: found.get(def.mask_id) ?? null }))
      .sort((a, b) => compareMaskIds(a.maskId, b.maskId));
    return { rarity, slots, owned: slots.filter((slot) => slot.mask).length };
  });
}
