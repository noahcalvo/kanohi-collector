import { selectableColors } from "./maskColors";
import { compareMaskIds } from "./maskOrder";
import type { CollectionMask, CompanyMember, Mask } from "./types";

/** What the Collection shows. Nothing here says which masks are missing, or how many colors. */
export interface Album {
  /** In mask order, with no gaps. */
  found: CollectionMask[];
  /** How many masks haven't been found. The page hints at it, and never shows the number. */
  toDiscover: number;
  colorsFound: number;
}

export function buildAlbum(allMasks: Mask[], collection: CollectionMask[]): Album {
  const found = collection
    .filter((mask) => mask.owned_count > 0)
    .sort((a, b) => compareMaskIds(a.mask_id, b.mask_id));
  return {
    found,
    toDiscover: allMasks.filter((def) => !found.some((mask) => mask.mask_id === def.mask_id)).length,
    colorsFound: found.reduce((sum, mask) => sum + selectableColors(mask).length, 0),
  };
}

/** The mask to show first: the one you wear, or else the first one found. */
export function openingMask(
  found: CollectionMask[],
  company: CompanyMember[],
): CollectionMask | null {
  const worn = company.find((member) => member.character === "you")?.worn;
  return found.find((mask) => mask.mask_id === worn?.mask_id) ?? found[0] ?? null;
}

/** How many go in a row that has room for `fits`, so every row is about as long. */
export function evenRowLength(count: number, fits: number): number {
  const rows = Math.ceil(count / fits);
  return Math.ceil(count / rows);
}
