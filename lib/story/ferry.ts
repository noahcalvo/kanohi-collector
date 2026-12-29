import type { GameStore } from "../store/gameStore";
import type { Appointment, StoryEntry } from "../types";

/**
 * After Nokama's introduction she asks for a drawing, and then comes the morning you make it.
 * Neither is judged from a player's masks, so they aren't among the ENTRIES.
 */
export const NOKAMA_JOINED = "joined:nokama";
export const REQUEST = "ferry:request";
export const CROSSING = "ferry:crossing";
export const FERRY: readonly string[] = [REQUEST, CROSSING];

/**
 * Saved with the end of Nokama's introduction. Before the ferry existed, that introduction
 * made the player the Chronicler at once, so whoever is without this has the title already.
 */
export const ASKED = "ferry:asked";

/** Without a pack for this long, the next card comes with a visit to Home instead. */
export const RESTING_MS = 3 * 24 * 3_600_000;

const COMES_AFTER: Record<string, string> = { [REQUEST]: NOKAMA_JOINED, [CROSSING]: REQUEST };

const find = (entries: StoryEntry[], key: string) => entries.find((entry) => entry.key === key);

/** How the player became the Chronicler, or null while they aren't. */
export function appointment(entries: StoryEntry[]): Appointment | null {
  if (find(entries, NOKAMA_JOINED)?.seen_at && !find(entries, ASKED)) return "earlier";
  return find(entries, CROSSING)?.seen_at ? "ferry" : null;
}

/** Saves the next card, if the one before it has been over for `restedMs`. */
export async function advanceFerry(
  userId: string,
  store: GameStore,
  restedMs = 0,
): Promise<void> {
  const entries = await store.getStoryEntries(userId);
  const next = FERRY.find((key) => !find(entries, key));
  const since = next && find(entries, COMES_AFTER[next])?.seen_at;
  if (!since || Date.now() - since.getTime() < restedMs) return;
  await store.addStoryEntries(userId, [next], new Date());
}
