import { SHRINE_AFTER } from "../constants";
import type { GameStore } from "../store/gameStore";
import type { StoryEntry } from "../types";

/** Saved once the shrine is found. From then on it keeps sets of masks, see lib/company/savedSets.ts. */
export const SHRINE = "shrine:found";

// Approved by Noah, word for word. See docs/superpowers/specs/2026-12-31-saved-sets-design.md.
export const SHRINE_WORDS = {
  button: "Save or switch masks",
  title: "The shrine",
  rests: "Masks rest here until you call them.",
  unsaved: "What everyone wears now isn't saved here yet.",
  empty: "Nothing rests here yet.",
  emptyWhenSaved: "Nothing rests here yet. Change some masks, then come back.",
  wear: "Wear these",
  save: "Save here",
  keep: "Keep it",
  replace: "Replace",
  wearing: "Wearing now",
  replaceQuestion: "Replace this set?",
  scene:
    "In the middle of the village stands a small round shrine. You've passed it many times. Today, three of its shelves have been swept clean.",
};

/** Saves that you've found it, once you've changed masks often enough. True if that was now. */
export async function findShrine(
  userId: string,
  entries: StoryEntry[],
  store: GameStore,
): Promise<boolean> {
  if (entries.some(({ key }) => key === SHRINE)) return false;
  if ((await store.countEvents(userId, "equip")) < SHRINE_AFTER) return false;
  await store.addStoryEntries(userId, [SHRINE], new Date());
  return true;
}
