import { DAILY_PACK_ID } from "./constants";
import { LITTLE_SHOP, favoriteIds, readFavorites, type Favorites } from "./favorites";
import { masks as maskDefs } from "./staticData";
import type { GameStore } from "./store/gameStore";
import { prismaStore } from "./store/prismaStore";
import type { Rarity, UserMask } from "./types";

/**
 * Saves which masks a player would never sell. A rarity that's left out stays as it is, and
 * null clears it. Possible from the moment the little shop is remembered.
 */
export async function saveFavorites(
  isGuest: boolean,
  userId: string,
  change: Partial<Favorites>,
  store: GameStore = prismaStore,
): Promise<Favorites> {
  const user = await store.getOrCreateUser(isGuest, userId);

  return store.atomically(async (tx) => {
    // The same lock as a pack open, so a pack and another tab's choice wait for this one.
    await tx.lockUserPackProgress(user.id, DAILY_PACK_ID);
    const entries = await tx.getStoryEntries(user.id);
    if (!entries.some(({ key }) => key === LITTLE_SHOP)) {
      throw new Error("Favorites can't be chosen yet");
    }
    const masks = await tx.getUserMasks(user.id);
    if (change.common != null) assertCanBe("COMMON", change.common, masks);
    if (change.rare != null) assertCanBe("RARE", change.rare, masks);

    const current = readFavorites(await tx.getFavoriteMasks(user.id, DAILY_PACK_ID));
    const next: Favorites = {
      common: change.common === undefined ? current.common : change.common,
      rare: change.rare === undefined ? current.rare : change.rare,
    };
    await tx.saveFavoriteMasks(user.id, DAILY_PACK_ID, favoriteIds(next));
    return next;
  });
}

function assertCanBe(rarity: Rarity, maskId: string, masks: UserMask[]) {
  if (maskDefs.find((m) => m.mask_id === maskId)?.base_rarity !== rarity) {
    throw new Error("That mask can't be this favorite");
  }
  if (!masks.some((m) => m.mask_id === maskId && m.owned_count > 0)) {
    throw new Error("User does not own mask");
  }
}
