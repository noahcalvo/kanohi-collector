import { CAST } from "../company/cast";
import { favor, fullPowerAt } from "../company/rules";
import { protodermisToNextLevel } from "../levelGain";
import { masks as maskDefs } from "../staticData";
import type { GiftKind, OwnedMask, Rarity, UserMask } from "../types";
import { FERRY, NOKAMA_JOINED } from "./ferry";
import { MEMORIES } from "./memories";
import { ACCOUNT, ALLIES, FIRST_FRIEND, FIRST_LEVEL, SOUND } from "./milestones";

export type Chapter = "arrivals" | "favor" | "discoveries" | "colors" | "mastery";

/** How far along a player is. Reached once they have what's needed. */
export interface Progress {
  have: number;
  need: number;
}

export type StoryMask = OwnedMask & Pick<UserMask, "essence">;

/** A moment of the story, judged only from a player's masks. */
export interface Entry {
  key: string;
  chapter: Chapter;
  /** What the crab brings for it. */
  gift: GiftKind | null;
  progress: (masks: StoryMask[]) => Progress;
}

const VAHI = "13";
const GOLDEN_AT = 6;
const LEVELS: Record<Rarity, number[]> = { COMMON: [5, 6, 7, 8, 10], RARE: [2, 3, 5], MYTHIC: [] };
// Just short of the next level, however much protodermis is saved.
const ALMOST = 0.99;

const friends = CAST.filter((c) => c.kind === "toa" || c.kind === "turaga");
const companions = CAST.filter((c) => c.kind === "matoran");
const toa = CAST.filter((c) => c.kind === "toa");
const collectable = maskDefs.filter((def) => def.base_rarity !== "MYTHIC");
const mask = (masks: StoryMask[], id: string) =>
  masks.find((m) => m.mask_id === id && m.owned_count > 0);
const giftWorth = (rarity: Rarity): GiftKind => (rarity === "COMMON" ? "pack" : "better");

const allOf = (key: string, rarity: Rarity): Entry => {
  const ids = maskDefs.filter((def) => def.base_rarity === rarity).map((def) => def.mask_id);
  return {
    key,
    chapter: "discoveries",
    gift: giftWorth(rarity),
    progress: (masks) => ({
      have: ids.filter((id) => mask(masks, id) !== undefined).length,
      need: ids.length,
    }),
  };
};

/** Every moment of the story, in the order they're told when they come together. */
export const ENTRIES: readonly Entry[] = [
  // A companion's arrival is their only moment.
  ...[...friends, ...companions].map(
    ({ id }): Entry => ({
      key: `joined:${id}`,
      chapter: "arrivals",
      gift: `joined:${id}` === NOKAMA_JOINED ? "pack" : null,
      progress: (masks) => ({ have: favor(id, masks), need: 1 }),
    }),
  ),
  {
    key: "light",
    chapter: "arrivals",
    gift: null,
    // Vahi brings it, and so does the first Golden Mask.
    progress: (masks) => ({
      have: Math.max(mask(masks, VAHI) ? GOLDEN_AT : 0, ...toa.map(({ id }) => favor(id, masks))),
      need: GOLDEN_AT,
    }),
  },
  ...friends.map(
    ({ id }): Entry => ({
      key: `full:${id}`,
      chapter: "favor",
      gift: null,
      progress: (masks) => ({ have: favor(id, masks), need: fullPowerAt(id)! }),
    }),
  ),
  ...toa.map(
    ({ id }): Entry => ({
      key: `golden:${id}`,
      chapter: "favor",
      gift: null,
      progress: (masks) => ({ have: favor(id, masks), need: GOLDEN_AT }),
    }),
  ),
  allOf("all-commons", "COMMON"),
  allOf("all-rares", "RARE"),
  // Every Toa could wear it, or every Turaga.
  ...collectable.map(
    ({ mask_id, base_rarity }): Entry => ({
      key: `colors:${mask_id}`,
      chapter: "colors",
      gift: giftWorth(base_rarity),
      progress: (masks) => {
        const own = mask(masks, mask_id);
        return { have: own ? friends.filter(({ id }) => favor(id, [own]) > 0).length : 0, need: 6 };
      },
    }),
  ),
  ...collectable.reduce<Entry[]>(
    (entries, { mask_id, base_rarity }) => [
      ...entries,
      ...LEVELS[base_rarity].map(
        (need): Entry => ({
          key: `level:${mask_id}:${need}`,
          chapter: "mastery",
          gift: giftWorth(base_rarity),
          progress: (masks) => ({ have: levelReached(mask(masks, mask_id), base_rarity), need }),
        }),
      ),
    ],
    [],
  ),
];

export const ALL_ENTRIES: string[] = ENTRIES.map(({ key }) => key);

export function reachedEntries(masks: StoryMask[]): string[] {
  return ENTRIES.filter(({ progress }) => isReached(progress(masks))).map(({ key }) => key);
}

/** All saved moments in display order, including those outside the mask chapters. */
export const MOMENTS: readonly Pick<Entry, "key" | "gift">[] = [
  ...ENTRIES,
  ...ALLIES.map(({ key }) => ({ key, gift: "region" as const })),
  ...[FIRST_LEVEL, ACCOUNT, FIRST_FRIEND, SOUND, ...FERRY].map((key) => ({
    key,
    gift: "pack" as const,
  })),
  ...MEMORIES.map((key) => ({ key, gift: null })),
];

/** What the crab brings for a moment. Null if it brings nothing, or there's no such moment. */
export function giftOf(key: string): GiftKind | null {
  return MOMENTS.find((entry) => entry.key === key)?.gift ?? null;
}

export function isReached({ have, need }: Progress): boolean {
  return have >= need;
}

/** The level, plus how much of the way to the next one is saved up. */
function levelReached(own: StoryMask | undefined, rarity: Rarity): number {
  if (!own) return 0;
  const cost = protodermisToNextLevel(own.level, rarity);
  return own.level + (cost === null ? 0 : Math.min(own.essence / cost, ALMOST));
}
