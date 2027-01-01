import { ALLIES, allyColor, type Allies } from "../story/milestones";
import type { Rarity, StoryEntry } from "../types";

/** A region's masks. Vahi belongs to none. */
export type LocalRarity = Exclude<Rarity, "MYTHIC">;

/** Saved for a player, so these never change. Names are display details. */
const KEYS = {
  "Ta-Wahi": "ta",
  "Ga-Wahi": "ga",
  "Le-Wahi": "le",
  "Po-Wahi": "po",
  "Ko-Wahi": "ko",
  "Onu-Wahi": "onu",
} as const;

export type RegionKey = (typeof KEYS)[keyof typeof KEYS];

export interface Region {
  key: RegionKey;
  allies: Allies;
  colors: Record<LocalRarity, string>;
  /** The Turaga's own mask, then the Toa's. */
  pair: readonly string[];
}

/** In the order of ALLIES. */
export const REGIONS: readonly Region[] = ALLIES.map((allies) => ({
  key: KEYS[allies.region as keyof typeof KEYS],
  allies,
  colors: { COMMON: allyColor(allies, "COMMON")!, RARE: allyColor(allies, "RARE")! },
  pair: [allies.turaga.ownMaskId!, allies.toa.ownMaskId!],
}));

/** Null for the whole island, and for a region only a newer version knows. */
export function regionOf(key: string | null | undefined): Region | null {
  return REGIONS.find((region) => region.key === key) ?? null;
}

/** With all six alliances, whether or not their scenes have been seen. */
export function canExplore(entries: Pick<StoryEntry, "key">[]): boolean {
  return ALLIES.every(({ key }) => entries.some((entry) => entry.key === key));
}
