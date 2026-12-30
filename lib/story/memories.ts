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

/** The one that's about the crab. */
export const NAMING_DAY = "memory:naming-day";

// Word for word from docs/superpowers/specs/2026-12-28-toa-turaga-chronicle/story-memories.md.
export const MEMORY_TEXT: Record<MemoryKey, { title: string; text: string }> = {
  "memory:wrong-size": {
    title: "The wrong size",
    text: `Your old mask was always slipping down your nose.

You remember being told you'd get used to it.

Whoever told you that was wrong.`,
  },
  "memory:first-morning": {
    title: "The first morning",
    text: `There was another beach.

Everyone was seeing the ocean for the first time. You were trying to get someone's attention.

A friend of yours wouldn't get up.`,
  },
  [NAMING_DAY]: {
    title: "Naming day",
    text: `You remember a great celebration. Several of your friends were given new names.

You were given the job of writing them down.

Then there was a much smaller ceremony, for the crab. You gave the name a lot of thought. You wrote "Pewku".`,
  },
  "memory:question": {
    title: "A question for Gali",
    text: `You remember asking Gali a question once.

She was very tall. You had to lean back to look at her.

The lightning had only just stopped, and neither of you seemed particularly concerned about it.`,
  },
  "memory:starfish": {
    title: "The starfish",
    text: `You remember sitting on the edge of a lily pad, looking for a starfish.

There were hundreds of them.

The one you wanted had teeth and was made of metal.`,
  },
  "memory:footprints": {
    title: "Seven sets of footprints",
    text: `There were seven of you once.

One couldn't swim. One hardly spoke. One could get somewhere before you'd noticed him leave.

You trusted them with your life.`,
  },
  "memory:new-move": {
    title: "The new move",
    text: `You remember a stadium full of people.

For one wonderful moment, you were upside down, the ball was exactly where you wanted it, and everyone was watching.

You remember the taste of sand.`,
  },
};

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
