import type { GameStore } from "../store/gameStore";
import { ASKED, NOKAMA_JOINED } from "./ferry";
import { isLessonKey } from "./lessons";

/** Saves that these moments and lessons were on screen. */
export async function finishScenes(
  userId: string,
  keys: string[],
  store: GameStore,
): Promise<void> {
  await store.atomically(async (tx) => {
    const entries = await tx.getStoryEntries(userId);
    const introduced =
      keys.includes(NOKAMA_JOINED) &&
      entries.some((entry) => entry.key === NOKAMA_JOINED && entry.seen_at === null);
    const added = [...(introduced ? [ASKED] : []), ...keys.filter(isLessonKey)];
    const now = new Date();
    if (added.length > 0) await tx.addStoryEntries(userId, added, now);
    await tx.markStorySeen(userId, [...keys, ...added], now);
  });
}
