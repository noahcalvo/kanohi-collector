import { CAST, character } from "../company/cast";
import { CRAB_VISITS_BEFORE_NAMING, HIDDEN_COLOR_CHANCE } from "../constants";
import type { HiddenColor } from "../draw";
import { LITTLE_SHOP } from "../favorites";
import type { CompanionId, CompanyMember, StoryEntry } from "../types";
import { ALLIES, FIRST_FRIEND, crabPacksOpened } from "./milestones";
import type { Story } from "./sync";

/** The side memories, in the order they're told. */
export const MEMORIES = [
  "memory:wrong-size",
  "memory:first-morning",
  "memory:naming-day",
  "memory:question",
  "memory:starfish",
  "memory:footprints",
  "memory:new-move",
  LITTLE_SHOP,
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
  [LITTLE_SHOP]: {
    title: "The little shop",
    text: `You dream of a little shop in a very large city.

There are things from all over the world on the shelves. Someone has been meaning to put prices on them.

You'd rather keep most of them.`,
  },
};

const KAUKAU = "2";
const KAUKAU_BEFORE_QUESTION = 3;
const PAKARI = "6";

/** Saved when you wear a Pakari, as nothing else remembers it once it's off. Never shown. */
export const WORE_PAKARI = "wore:pakari";

/** Whether you have one on. Your old mask is a Pakari too, but it isn't from your collection. */
export function wearsPakari(company: CompanyMember[]): boolean {
  return company.some(({ character: id, worn }) => id === "you" && worn?.mask_id === PAKARI);
}

const seen = (entries: StoryEntry[], key: string) =>
  entries.some((entry) => entry.key === key && entry.seen_at !== null);

/** Whether they have every Common and every Rare. Nothing has to be shown for that first. */
export const hasBothSets = (entries: StoryEntry[]) =>
  ["all-commons", "all-rares"].every((set) => entries.some(({ key }) => key === set));

/** What brings each memory back. A scene counts once it has been shown. */
const READY: Record<MemoryKey, (story: Story) => boolean> = {
  "memory:wrong-size": ({ company, entries }) =>
    wearsPakari(company) || entries.some(({ key }) => key === WORE_PAKARI),
  "memory:first-morning": ({ entries }) => seen(entries, "ally:tahu"),
  // Having friends brings nothing in the story sooner.
  [NAMING_DAY]: ({ entries }) =>
    crabPacksOpened(entries.filter(({ key }) => key !== FIRST_FRIEND)) >= CRAB_VISITS_BEFORE_NAMING,
  "memory:question": ({ masks, entries }) =>
    masks.some((m) => m.mask_id === KAUKAU && m.owned_count >= KAUKAU_BEFORE_QUESTION) &&
    seen(entries, "joined:gali"),
  "memory:starfish": ({ entries }) => seen(entries, "ally:gali"),
  "memory:footprints": ({ entries }) =>
    CAST.filter((c) => c.kind === "toa").every(({ id }) => seen(entries, `joined:${id}`)),
  "memory:new-move": ({ entries }) => seen(entries, "ally:pohatu"),
  [LITTLE_SHOP]: ({ entries }) => hasBothSets(entries),
};

/** The memories that could come back now, in the order they're told. */
export function readyMemories(story: Story): MemoryKey[] {
  return MEMORIES.filter(
    (memory) => !story.entries.some(({ key }) => key === memory) && READY[memory](story),
  );
}

/** Whose hidden color each of these memories makes possible. Their village has a say too. */
const OPENS: Partial<Record<MemoryKey, CompanionId>> = {
  "memory:wrong-size": "onepu",
  "memory:first-morning": "jaller",
  "memory:footprints": "maku",
};

/** Whether the scene for becoming an ally of this village has been shown. */
const isAlly = (entries: StoryEntry[], region: string | null) =>
  ALLIES.some((pair) => pair.region === region && seen(entries, pair.key));

/** The colors a pack may try for. You've seen the memory, and are an ally of their village. */
export function hiddenColors(entries: StoryEntry[]): HiddenColor[] {
  return MEMORIES.reduce<HiddenColor[]>((colors, memory) => {
    const id = OPENS[memory];
    if (!id || !seen(entries, memory)) return colors;
    const { ownMaskId, color, region } = character(id);
    if (!isAlly(entries, region)) return colors;
    return [...colors, { mask_id: ownMaskId!, color: color!, chance: HIDDEN_COLOR_CHANCE[id] }];
  }, []);
}
