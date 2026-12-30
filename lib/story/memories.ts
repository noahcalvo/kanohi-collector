import { character } from "../company/cast";
import { HIDDEN_COLOR_CHANCE } from "../constants";
import type { HiddenColor } from "../draw";
import type { CompanionId, StoryEntry } from "../types";

/** The side memories, in the order they're told. */
export const MEMORIES = [
  "memory:wrong-size",
  "memory:first-morning",
  "memory:naming-day",
  "memory:question",
  "memory:starfish",
  "memory:footprints",
  "memory:new-move",
] as const;

export type MemoryKey = (typeof MEMORIES)[number];

export function isMemory(key: string): key is MemoryKey {
  return MEMORIES.some((memory) => memory === key);
}

/** Whose hidden color each of these memories makes possible. */
const OPENS: Partial<Record<MemoryKey, CompanionId>> = {
  "memory:wrong-size": "onepu",
  "memory:first-morning": "jaller",
  "memory:footprints": "maku",
};

/** The colors a pack may try for, one for each memory that has been seen. */
export function hiddenColors(entries: StoryEntry[]): HiddenColor[] {
  return MEMORIES.reduce<HiddenColor[]>((colors, memory) => {
    const id = OPENS[memory];
    if (!id || !entries.some((entry) => entry.key === memory && entry.seen_at)) return colors;
    const { ownMaskId, color } = character(id);
    return [...colors, { mask_id: ownMaskId!, color: color!, chance: HIDDEN_COLOR_CHANCE[id] }];
  }, []);
}
