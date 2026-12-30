import { DAILY_PACK_ID, MEMORY_REST_MS } from "../constants";
import { LITTLE_SHOP } from "../favorites";
import type { GameStore } from "../store/gameStore";
import type { StoryEntry } from "../types";
import { MOMENTS } from "./entries";
import { hasBothSets, isMemory, readyMemories, type MemoryKey } from "./memories";
import { pendingScenes } from "./scenes";
import { readStory, type Story } from "./sync";

/**
 * The memory whose turn it is, or null. Every other scene goes first, and each memory rests
 * before the next one. With `restedMs`, nothing in the story may have happened for that long.
 *
 * Step 2's main memories go before these when both are ready.
 */
export function nextMemory(story: Story, now: Date, restedMs?: number): MemoryKey | null {
  const { entries } = story;
  const isWithin = (at: Date | null, ms: number) =>
    at !== null && now.getTime() - at.getTime() < ms;

  if (pendingScenes(entries).length > 0) return null;
  if (entries.some(({ key, seen_at }) => isMemory(key) && isWithin(seen_at, MEMORY_REST_MS))) {
    return null;
  }
  if (restedMs !== undefined) {
    // Lessons and markers are saved beside the moments, but nothing happens in them.
    const moments = entries.filter(({ key }) => MOMENTS.some((moment) => moment.key === key));
    const isRecent = ({ reached_at, seen_at }: StoryEntry) =>
      isWithin(reached_at, restedMs) || isWithin(seen_at, restedMs);
    if (moments.some(isRecent)) return null;
  }
  const ready = readyMemories(story);
  // It's about the pack that completed the twelve, so it doesn't queue behind older ones.
  return ready.find((key) => key === LITTLE_SHOP) ?? ready[0] ?? null;
}

/**
 * Saves the little shop straight after the pack that completes the twelve. It waits for no
 * rest and no arrival, only for another memory whose scene isn't over. The caller holds the
 * lock, and asks before any other memory gets its turn.
 */
export async function advanceShop(userId: string, store: GameStore): Promise<boolean> {
  const entries = await store.getStoryEntries(userId);
  const mustWait = entries.some(
    ({ key, seen_at }) => key === LITTLE_SHOP || (isMemory(key) && seen_at === null),
  );
  if (mustWait || !hasBothSets(entries)) return false;
  await store.addStoryEntries(userId, [LITTLE_SHOP], new Date());
  return true;
}

/** Saves the memory whose turn it is. False if it's nobody's, which takes no lock. */
export async function advanceMemories(
  userId: string,
  store: GameStore,
  restedMs?: number,
): Promise<boolean> {
  if (!nextMemory(await readStory(userId, store), new Date(), restedMs)) return false;

  return store.atomically(async (tx) => {
    // Another request may have saved one while we waited for the lock, so look again.
    await tx.lockUserPackProgress(userId, DAILY_PACK_ID);
    const now = new Date();
    const key = nextMemory(await readStory(userId, tx), now, restedMs);
    if (!key) return false;
    await tx.addStoryEntries(userId, [key], now);
    return true;
  });
}
