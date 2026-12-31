/**
 * The rules proposed in docs/superpowers/specs/2026-12-31-mata-nui-exploration-proposal.md,
 * for the simulation only. The game doesn't use them, and Noah hasn't approved them.
 *
 * They wrap the real draw instead of copying it: a pair of allies already limits pickMasks to
 * what a Toa is missing, and already fixes a color in openMasks.
 */
import { noBuffs } from "../../lib/buffs";
import { favor, wearable } from "../../lib/company/rules";
import { COLOR_BUFF_CAP, RARITY_BASE_PROBS } from "../../lib/constants";
import { newUserMask, openMasks, pickMasks, type HiddenColor, type Odds, type Search } from "../../lib/draw";
import { favoriteChance, favoriteOf, type Favorites } from "../../lib/favorites";
import { masks as maskDefs } from "../../lib/staticData";
import type { GameStore } from "../../lib/store/gameStore";
import { allyColor, type Allies } from "../../lib/story/milestones";
import type { BuffTotals, DrawResultItem, Mask, Rarity, UserMask } from "../../lib/types";

export const SEARCH_CHANCE = 0.5;
const FINDS_PER_SIDE = 6;
const PAIR_BASE = 200;
const OTHER_BASE = 100;

/** "flat" is the literal 50% upgrade that the proposal argues against. */
export type Promotion = "none" | "scaled" | "flat";
/** The most one duplicate of a finished village's pair can give. Null: no bonus at all. */
export type Ceiling = 800 | 400 | null;

export interface Slot {
  mask: Mask;
  /** A successful search, which promises the region's color. */
  guaranteed: boolean;
}

type Rand = () => number;
type OrdinaryRarity = Exclude<Rarity, "MYTHIC">;

const ofRarity = (rarity: Rarity) => maskDefs.filter((def) => def.base_rarity === rarity);
const resident = ({ toa, turaga }: Allies, rarity: OrdinaryRarity) => (rarity === "RARE" ? toa : turaga);

/** The types of a rarity that have never been found in the region's color. */
export function missingIn(region: Allies, rarity: OrdinaryRarity, masks: UserMask[]): Mask[] {
  const found = wearable(resident(region, rarity).id, masks).map(({ mask_id }) => mask_id);
  return ofRarity(rarity).filter(({ mask_id }) => !found.includes(mask_id));
}

export function isFinished({ toa, turaga }: Allies, masks: UserMask[]): boolean {
  return [toa, turaga].every(({ id }) => favor(id, masks) >= FINDS_PER_SIDE);
}

/** The chance that a Common becomes a missing Rare, once the Common side is complete. */
export function promotionChance(promotion: Promotion, rarityOdds: number): number {
  if (promotion === "none") return 0;
  return promotion === "flat" ? 0.5 : (RARITY_BASE_PROBS.RARE * (1 + rarityOdds)) / 2;
}

/** The chance of the region's color on a slot without a promise. Gray has the rest. */
export function localChance(colorVariants: number): number {
  return 0.5 * (1 + colorVariants / COLOR_BUFF_CAP);
}

/** Which masks a pack holds while visiting a region. Both are drawn from the same snapshot. */
export function pickExploring(
  odds: Odds[],
  powers: BuffTotals,
  masks: UserMask[],
  rand: Rand,
  region: Allies,
  search: Search | undefined,
  promotion: Promotion,
): Slot[] {
  // By the second draw the player knows the first type, though not in the region's color.
  let known = masks;
  return odds.map((chance) => {
    const slot = pickSlot(chance, powers, known, rand, region, search, promotion);
    if (!owns(known, slot.mask)) {
      known = [...known, { ...newUserMask("", slot.mask.mask_id), owned_count: 1 }];
    }
    return slot;
  });
}

function pickSlot(
  odds: Odds,
  powers: BuffTotals,
  masks: UserMask[],
  rand: Rand,
  region: Allies,
  search: Search | undefined,
  promotion: Promotion,
): Slot {
  // The real rarity roll. The type that comes with it isn't used.
  const rolled = pickMasks([odds], { ...noBuffs(), rarity_odds: powers.rarity_odds }, masks, rand)[0];
  if (rolled.base_rarity === "MYTHIC") return { mask: rolled, guaranteed: false };

  const missingRares = missingIn(region, "RARE", masks);
  const missingCommons = missingIn(region, "COMMON", masks);
  if (
    promotion !== "none" &&
    rolled.base_rarity === "COMMON" &&
    missingCommons.length === 0 &&
    missingRares.length > 0 &&
    rand() < promotionChance(promotion, powers.rarity_odds)
  ) {
    const found = pickMissing(region, "RARE", masks, rand, discoveryFor("RARE", powers, masks));
    return { mask: favoriteIn(missingRares, found, masks, rand, search), guaranteed: true };
  }

  const rarity = rolled.base_rarity;
  const all = ofRarity(rarity);
  const missing = rarity === "RARE" ? missingRares : missingCommons;
  const first = pickMasks(
    [rarity === "RARE" ? "rare" : "common"],
    discoveryFor(rarity, powers, masks),
    masks,
    rand,
  )[0];
  if (missing.length === 0) {
    return { mask: favoriteIn(all, first, masks, rand, search), guaranteed: false };
  }
  if (missing.includes(first)) {
    return { mask: favoriteIn(missing, first, masks, rand, search), guaranteed: false };
  }
  if (rand() < SEARCH_CHANCE) {
    const found = pickMissing(region, rarity, masks, rand, noBuffs());
    return { mask: favoriteIn(missing, found, masks, rand, search), guaranteed: true };
  }
  const repeats = all.filter((def) => !missing.includes(def));
  return { mask: favoriteIn(repeats, first, masks, rand, search), guaranteed: false };
}

/** A missing type with the usual weights, which pickMasks gives a Toa's pack. */
function pickMissing(
  region: Allies,
  rarity: OrdinaryRarity,
  masks: UserMask[],
  rand: Rand,
  powers: BuffTotals,
): Mask {
  const looksFor = { ...region, toa: resident(region, rarity) };
  return pickMasks([rarity === "RARE" ? "rare" : "common"], powers, masks, rand, looksFor)[0];
}

/** Discovery only while a type is unknown, so later it doesn't even ask for a number. */
function discoveryFor(rarity: Rarity, powers: BuffTotals, masks: UserMask[]): BuffTotals {
  const knowsAll = ofRarity(rarity).every((def) => owns(masks, def));
  return { ...noBuffs(), discovery: knowsAll ? 0 : powers.discovery };
}

function favoriteIn(
  group: Mask[],
  drawn: Mask,
  masks: UserMask[],
  rand: Rand,
  search: Search | undefined,
): Mask {
  if (!search || group.length < 2 || !owns(masks, drawn)) return drawn;
  const id = favoriteOf(search.favorites, drawn.base_rarity);
  const favorite = group.find((def) => def.mask_id === id);
  if (!favorite || favorite === drawn) return drawn;
  const chance = favoriteChance(search.lift, group.length);
  return chance > 0 && rand() < chance ? favorite : drawn;
}

function owns(masks: UserMask[], { mask_id }: Mask): boolean {
  return masks.some((mask) => mask.mask_id === mask_id && mask.owned_count > 0);
}

/** Opens a pack picked in a region, one slot after the other. */
export async function openExploring(
  store: GameStore,
  {
    userId,
    powers,
    slots,
    rand,
    region,
    ceiling,
    hidden = [],
    favorites,
  }: {
    userId: string;
    powers: BuffTotals;
    slots: Slot[];
    rand: Rand;
    region: Allies;
    ceiling: Ceiling;
    hidden?: HiddenColor[];
    favorites?: Favorites;
  },
): Promise<DrawResultItem[]> {
  // Before either slot, so the pack that finishes the village has no bonus yet.
  const isComplete = isFinished(region, await store.getUserMasks(userId));
  const results: DrawResultItem[] = [];
  for (const { mask, guaranteed } of slots) {
    const masks = await store.getUserMasks(userId);
    const own = masks.find(({ mask_id }) => mask_id === mask.mask_id);
    const isPair = [region.toa, region.turaga].some(({ ownMaskId }) => ownMaskId === mask.mask_id);
    const color =
      mask.base_rarity === "MYTHIC" ? null : colorOf(mask.base_rarity, own, guaranteed, powers, rand, region, hidden);
    const opened = await openMasks(store, {
      userId,
      masks,
      powers: isComplete && isPair ? withPairBonus(powers, ceiling) : powers,
      inside: [mask],
      rand,
      allies: color === null ? undefined : inColor(region, color),
      favorites,
    });
    results.push(...opened);
  }
  return results;
}

function colorOf(
  rarity: OrdinaryRarity,
  own: UserMask | undefined,
  guaranteed: boolean,
  powers: BuffTotals,
  rand: Rand,
  region: Allies,
  hidden: HiddenColor[],
): string {
  const local = allyColor(region, rarity)!;
  if (guaranteed) return local;
  // The same check as openMasks makes: only on a mask they have, in a color they don't.
  const possible =
    own && own.owned_count > 0
      ? hidden.find(({ mask_id, color }) => mask_id === own.mask_id && !own.unlocked_colors.includes(color))
      : undefined;
  if (possible && rand() < possible.chance) return possible.color;
  return rand() < localChance(powers.color_variants) ? local : "standard";
}

/** A pair of allies whose packs come in this color, as openMasks reads it from them. */
function inColor(region: Allies, color: string): Allies {
  return { ...region, toa: { ...region.toa, color }, turaga: { ...region.turaga, color } };
}

/** The company bonus that turns the usual base of 100 into 200, up to the ceiling. */
function withPairBonus(powers: BuffTotals, ceiling: Ceiling): BuffTotals {
  if (ceiling === null) return powers;
  const worth = Math.min(PAIR_BASE * (1 + powers.protodermis), ceiling);
  return { ...powers, protodermis: worth / OTHER_BASE - 1 };
}

/** Just enough of a store for openMasks, kept in memory. There's never a database here. */
export function maskStore(masks: UserMask[] | Map<string, UserMask>): GameStore {
  const byId = Array.isArray(masks) ? new Map(masks.map((mask) => [mask.mask_id, mask])) : masks;
  const store: Partial<GameStore> = {
    getUserMasks: async () => Array.from(byId.values()),
    upsertUserMask: async (mask) => {
      byId.set(mask.mask_id, mask);
    },
    appendEvent: async () => {},
  };
  return store as GameStore;
}
