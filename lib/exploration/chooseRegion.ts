import { CANT_EXPLORE, DAILY_PACK_ID, LOOK_WAITING } from "../constants";
import type { GameStore } from "../store/gameStore";
import { prismaStore } from "../store/prismaStore";
import { canExplore, regionOf, type RegionKey } from "./regions";
import { CANT_EXPLORE_LINE, LOOK_WAITING_LINE } from "./words";

/**
 * Saves where a player explores, or null for the whole island. Nothing else changes. A pack
 * that was looked into has to be opened first, as swapping it would find one somewhere else.
 */
export async function chooseRegion(
  isGuest: boolean,
  userId: string,
  region: RegionKey | null,
  store: GameStore = prismaStore,
): Promise<RegionKey | null> {
  if (region !== null && !regionOf(region)) throw new Error("Unknown region");
  const user = await store.getOrCreateUser(isGuest, userId);

  return store.atomically(async (tx) => {
    // The same lock as a pack open, so each pack is found wholly in one place.
    await tx.lockUserPackProgress(user.id, DAILY_PACK_ID);
    // Whether the scene has been seen is for the page to wait for: a lost save of that
    // mustn't refuse someone who can see the map.
    if (!canExplore(await tx.getStoryEntries(user.id))) {
      throw refusal(CANT_EXPLORE_LINE, CANT_EXPLORE);
    }
    // One that only a newer version knows is the whole island here. Choosing that keeps it.
    const current = regionOf(await tx.getExploring(user.id, DAILY_PACK_ID))?.key ?? null;
    if (current === region) return region;
    if ((await tx.getWaitingLook(user.id, DAILY_PACK_ID)).length > 0) {
      throw refusal(LOOK_WAITING_LINE, LOOK_WAITING);
    }
    await tx.saveExploring(user.id, DAILY_PACK_ID, region);
    return region;
  });
}

function refusal(message: string, code: string): Error {
  return Object.assign(new Error(message), { statusCode: 409, extra: { code } });
}
