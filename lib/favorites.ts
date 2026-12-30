import { computeMaskBuffValue } from "./clientConstants";
import { isCompanion } from "./company/cast";
import { powerShare } from "./company/rules";
import { FAVORITE_SHARE_LIMIT, FAVORITE_STEP } from "./constants";
import { masks as maskDefs } from "./staticData";
import type { CompanyMember, OwnedMask, Rarity } from "./types";

/** The masks a player would never sell, one of each rarity at most. */
export interface Favorites {
  common: string | null;
  rare: string | null;
}

/** The memory that lets a player choose them. */
export const LITTLE_SHOP = "memory:little-shop" as const;

export const NO_FAVORITES: Favorites = { common: null, rare: null };

/** Home can finish the scene before the next /api/me response includes favorites. */
export function knowsFavorites(favorites: Favorites | null | undefined, over: readonly string[]): boolean {
  return favorites != null || over.includes(LITTLE_SHOP);
}

const rarityOf = (id: string) => maskDefs.find((m) => m.mask_id === id)?.base_rarity;

/** The most of `favoriteLift` that counts. Either rarity has as many masks. */
export const FAVORITE_LIFT_LIMIT =
  FAVORITE_SHARE_LIMIT * maskDefs.filter((m) => m.base_rarity === "COMMON").length - 1;

/** What a Kaukau or a Ruru adds to the lift, and 0 for any other mask. */
export function liftOf(maskId: string, level: number, share: 1 | 0.5): number {
  return (FAVORITE_STEP[maskId] ?? 0) * level * share;
}

/**
 * What a mask gives, for its line of words. Once the player can have favorites, a Kaukau and a
 * Ruru are about those.
 */
export function maskValue(
  maskId: string,
  level: number,
  { share = 1, hasFavorites = false }: { share?: 1 | 0.5; hasFavorites?: boolean } = {},
): number {
  if (hasFavorites && maskId in FAVORITE_STEP) return liftOf(maskId, level, share);
  const def = maskDefs.find((m) => m.mask_id === maskId);
  return def ? computeMaskBuffValue(def.buff_base_value, level, share) : 0;
}

/** What everyone adds together, at half or full power. Unlimited. */
export function favoriteLift(company: CompanyMember[], masks: OwnedMask[]): number {
  return company.reduce((lift, { character, worn }) => {
    const mask = worn && masks.find((m) => m.mask_id === worn.mask_id);
    // A companion's power is its own, whatever mask it's in.
    if (!mask || isCompanion(character)) return lift;
    return lift + liftOf(mask.mask_id, mask.level, powerShare(character, mask.mask_id, masks));
  }, 0);
}

/** Whether anyone looks for favorites at all. */
export function someoneSearches(company: CompanyMember[]): boolean {
  return company.some(
    ({ character, worn }) => worn && worn.mask_id in FAVORITE_STEP && !isCompanion(character),
  );
}

/** How much of its rarity a favorite is, for someone who owns all of it. */
export function favoriteShare(lift: number, masksInRarity: number): number {
  return Math.min(FAVORITE_SHARE_LIMIT, (1 + lift) / masksInRarity);
}

/** The chance that a duplicate becomes the favorite, which gives that share. */
export function favoriteChance(lift: number, masksInRarity: number): number {
  if (lift <= 0) return 0;
  const without = 1 / masksInRarity;
  return (favoriteShare(lift, masksInRarity) - without) / (1 - without);
}

/** The favorite of a rarity, or null. A Mythic can't be one. */
export function favoriteOf(favorites: Favorites, rarity: Rarity): string | null {
  if (rarity === "COMMON") return favorites.common;
  return rarity === "RARE" ? favorites.rare : null;
}

/** Picks a mask for its rarity, or puts it back if it's the one. A Mythic changes nothing. */
export function togglePick(
  picked: Favorites,
  { mask_id, rarity }: { mask_id: string; rarity: Rarity },
): Favorites {
  if (rarity === "MYTHIC") return picked;
  const next = favoriteOf(picked, rarity) === mask_id ? null : mask_id;
  return rarity === "COMMON" ? { ...picked, common: next } : { ...picked, rare: next };
}

/** From the saved ids. Skips ids it doesn't know and Mythics. The first of a rarity counts. */
export function readFavorites(ids: string[]): Favorites {
  const first = (rarity: Rarity) => ids.find((id) => rarityOf(id) === rarity) ?? null;
  return { common: first("COMMON"), rare: first("RARE") };
}

/** Back to ids, Common first, without the nulls. */
export function favoriteIds({ common, rare }: Favorites): string[] {
  return [common, rare].filter((id): id is string => id !== null);
}
