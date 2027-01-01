import { randomUUID } from "crypto";
import { wearable } from "./company/rules";
import {
  DISCOVERY_ATTEMPTS_LIMIT,
  DISCOVERY_REROLL_CAP,
  DUPLICATE_ESSENCE,
  RARITY_BASE_PROBS,
} from "./constants";
import { localColor, localWorth, type Visit } from "./exploration/rules";
import { favoriteChance, favoriteOf, type Favorites } from "./favorites";
import { applyLeveling } from "./levelGain";
import { getAvailableColors } from "./maskColors";
import { compareMaskIds } from "./maskOrder";
import { masks as maskDefs } from "./staticData";
import type { GameStore } from "./store/gameStore";
import { allyColor, type Allies } from "./story/milestones";
import type { BuffTotals, DrawResultItem, Mask, Rarity, UserMask } from "./types";

/** What one mask in a pack can turn out to be. */
export type Odds = "normal" | "rare-or-better" | "common" | "rare";

/** A color a mask can only come in once you're an ally of its village and have seen a memory. */
export interface HiddenColor {
  mask_id: string;
  color: string;
  chance: number;
}

/** The masks a player would never sell, and how hard everyone looks for them. */
export interface Search {
  favorites: Favorites;
  lift: number;
}

/**
 * Which masks a pack holds, one for each of the `odds`. Their colors come when it's opened.
 * A region's pack, from its `allies`, brings a Rare its Toa doesn't have yet, so nobody
 * searches it for favorites.
 */
export function pickMasks(
  odds: Odds[],
  powers: BuffTotals,
  masks: UserMask[],
  rand: () => number,
  allies?: Allies,
  search?: Search,
): Mask[] {
  const ownedIds = new Set(masks.filter((m) => m.owned_count > 0).map((m) => m.mask_id));
  const toaHas = allies ? wearable(allies.toa.id, masks).map((worn) => worn.mask_id) : [];
  return odds.map((chance) => {
    const rarity = sampleRarity(chance, powers.rarity_odds, rand);
    const ofRarity = maskDefs.filter((m) => m.base_rarity === rarity);
    const missing = ofRarity.filter((m) => !toaHas.includes(m.mask_id));
    // Once the Toa has them all, it can be any of them.
    const candidates = missing.length > 0 ? missing : ofRarity;
    const first = sampleMask(candidates, rand, ownedIds);
    const found = discoveryReroll(candidates, rand, powers.discovery, first, ownedIds);
    const def = allies ? found : favoriteInstead(candidates, rand, found, ownedIds, search);
    // By the next one, the player has this one.
    ownedIds.add(def.mask_id);
    return def;
  });
}

/**
 * Opens a pack with these masks `inside`: draws their colors, and saves the masks and
 * their events. The caller holds the player's lock, and read their masks after taking it.
 */
export async function openMasks(
  store: GameStore,
  {
    userId,
    masks,
    powers,
    inside,
    rand,
    source,
    allies,
    hidden,
    favorites,
    visit,
    promised,
  }: {
    userId: string;
    masks: UserMask[];
    powers: BuffTotals;
    inside: Mask[];
    rand: () => number;
    source?: string;
    /** Whose colors these masks come in, whatever the odds say. */
    allies?: Allies;
    /** The hidden colors this player could find. */
    hidden?: HiddenColor[];
    /** One at its highest level passes its protodermis on. */
    favorites?: Favorites;
    /** The region this pack is found in. Without one, it's from the whole island. */
    visit?: Visit;
    /** The colors already settled when the masks were chosen, by their place in `inside`. */
    promised?: (string | null)[];
  },
): Promise<DrawResultItem[]> {
  const byId = new Map(masks.map((m) => [m.mask_id, m] as const));
  const results: DrawResultItem[] = [];

  for (const def of inside) {
    const rarity = def.base_rarity;
    const before = byId.get(def.mask_id) ?? newUserMask(userId, def.mask_id);
    const color =
      (allies && allyColor(allies, rarity)) ??
      // Each mask before this one has its result.
      promised?.[results.length] ??
      tryHidden(before, rand, hidden) ??
      (visit && localColor(visit.region, rarity, powers.color_variants, rand)) ??
      sampleColor(def, before.unlocked_colors, rand, powers.color_variants);
    const isNew = before.owned_count === 0;
    const wasColorNew = !before.unlocked_colors.includes(color);
    // Half-power Miru and Rau can sum to 127.49999999999999 instead of 127.5.
    const usual = Math.round(DUPLICATE_ESSENCE * (1 + powers.protodermis) + 1e-9);
    const worth = isNew ? 0 : localWorth(def.mask_id, powers.protodermis, visit) ?? usual;
    const isFullFavorite =
      favorites !== undefined &&
      favoriteOf(favorites, rarity) === def.mask_id &&
      before.level >= def.max_level;
    const heir = isFullFavorite ? neediest(def, byId) : undefined;
    const essenceAwarded = heir ? 0 : worth;

    const after = applyLeveling(
      {
        ...before,
        owned_count: before.owned_count + 1,
        essence: before.essence + essenceAwarded,
        last_acquired_at: new Date(),
        // A Mythic only ever has its own color.
        unlocked_colors: rarity === "MYTHIC" ? [color] : addColor(before.unlocked_colors, color),
        equipped_color: isNew || rarity === "MYTHIC" ? color : before.equipped_color,
      },
      rarity,
    );
    byId.set(def.mask_id, after);
    await store.upsertUserMask(after);
    if (heir) {
      const helped = applyLeveling({ ...heir.mask, essence: heir.mask.essence + worth }, heir.def.base_rarity);
      byId.set(heir.def.mask_id, helped);
      await store.upsertUserMask(helped);
    }

    await store.appendEvent({
      event_id: randomUUID(),
      user_id: userId,
      type: "mask_pull",
      payload: {
        mask_id: def.mask_id,
        rarity,
        color,
        is_new: isNew,
        was_color_new: wasColorNew,
        ...(source && { source }),
      },
      timestamp: new Date(),
    });

    results.push({
      mask_id: def.mask_id,
      name: def.name,
      rarity,
      color,
      is_new: isNew,
      was_color_new: wasColorNew,
      essence_awarded: essenceAwarded,
      essence_remaining: after.essence,
      final_essence_remaining: after.essence,
      level_before: before.level,
      level_after: after.level,
      final_level_after: after.level,
      unlocked_colors: after.unlocked_colors,
      transparent: def.transparent,
      offsetY: def.maskOffsetY,
      ...(heir && { passed_to: { mask_id: heir.def.mask_id, name: heir.def.name } }),
    });
  }

  // The same mask can come twice in one pack, or be helped by a favorite.
  return results.map((result) => {
    const { essence, level } = byId.get(result.mask_id)!;
    return { ...result, final_essence_remaining: essence, final_level_after: level };
  });
}

/**
 * Who can use a full favorite's protodermis best: the lowest level of its rarity, then the
 * least protodermis, then the order of the catalogue. Nobody if they're all full too.
 */
function neediest(
  favorite: Mask,
  masks: ReadonlyMap<string, UserMask>,
): { def: Mask; mask: UserMask } | undefined {
  return maskDefs
    .reduce<{ def: Mask; mask: UserMask }[]>((list, def) => {
      const mask = masks.get(def.mask_id);
      const canUseIt =
        mask !== undefined &&
        mask.owned_count > 0 &&
        def.base_rarity === favorite.base_rarity &&
        mask.level < def.max_level;
      return canUseIt ? [...list, { def, mask }] : list;
    }, [])
    .sort(
      (a, b) =>
        a.mask.level - b.mask.level ||
        a.mask.essence - b.mask.essence ||
        compareMaskIds(a.def.mask_id, b.def.mask_id),
    )[0];
}

/**
 * A hidden color is only tried on a mask the player has, in a color they haven't found.
 * Otherwise no number is asked for, so the draw is the same as without one.
 */
function tryHidden(
  mask: UserMask,
  rand: () => number,
  hidden: HiddenColor[] = [],
): string | undefined {
  if (mask.owned_count === 0) return undefined;
  const possible = hidden.find(
    ({ mask_id, color }) => mask_id === mask.mask_id && !mask.unlocked_colors.includes(color),
  );
  return possible && rand() < possible.chance ? possible.color : undefined;
}

/** A mask the player doesn't own yet. */
export function newUserMask(userId: string, maskId: string): UserMask {
  return {
    id: randomUUID(),
    user_id: userId,
    mask_id: maskId,
    owned_count: 0,
    essence: 0,
    level: 1,
    equipped_slot: "NONE",
    unlocked_colors: [],
    equipped_color: "standard",
    last_acquired_at: new Date(),
  };
}

export function addColor(unlocked: string[], color: string): string[] {
  return unlocked.includes(color) ? unlocked : [...unlocked, color];
}

export function seededRandom(seed: string): () => number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h += h << 13;
    h ^= h >>> 7;
    h += h << 3;
    h ^= h >>> 17;
    h += h << 5;
    return (h >>> 0) / 4294967296;
  };
}

function weightedSample<T>(
  items: T[],
  weights: number[],
  rand: () => number,
): T {
  const total = weights.reduce((a, b) => a + b, 0);
  const r = rand() * total;
  let acc = 0;
  for (let i = 0; i < items.length; i += 1) {
    acc += weights[i];
    if (r <= acc) return items[i];
  }
  return items[items.length - 1];
}

export function sampleRarity(odds: Odds, bonus: number, rand: () => number): Rarity {
  if (odds === "common") return "COMMON";
  if (odds === "rare") return "RARE";
  const scale = 1 + bonus;
  const rare = RARITY_BASE_PROBS.RARE * scale;
  const mythic = RARITY_BASE_PROBS.MYTHIC * scale;
  if (odds === "rare-or-better") return weightedSample(["MYTHIC", "RARE"], [mythic, rare], rand);
  const common = Math.max(1 - (rare + mythic), 1e-6);
  return weightedSample(["MYTHIC", "RARE", "COMMON"], [mythic, rare, common], rand);
}

function sampleColor(
  def: Mask,
  unlockedColors: string[],
  rand: () => number,
  colorVariantBonus = 0,
): string {
  if (def.base_rarity === "MYTHIC") {
    if (!def.original_color) {
      throw new Error(
        `Invariant: MYTHIC mask missing original_color (mask_id=${def.mask_id})`,
      );
    }
    return def.original_color;
  }

  // Get available colors based on rarity
  const allNonStandardColors = getAvailableColors(
    def.base_rarity,
    def.generation,
    def.original_color,
  ).filter((c) => c !== "standard");
  const remainingColors = allNonStandardColors.filter(
    (c) => !unlockedColors.includes(c),
  );

  if (remainingColors.length === 0) {
    return "standard";
  }

  // Normalize only the colors still available. At +150% gray has no weight.
  const colorWeights: Record<string, number> = {};
  const numRemaining = remainingColors.length;
  const colorBuffMultiplier = 1 + colorVariantBonus;
  const otherColorProb = 0.2 * colorBuffMultiplier / numRemaining;

  const gray = 0.6 - 0.4 * colorVariantBonus;
  if (gray > 0) colorWeights["standard"] = gray;
  for (const color of remainingColors) {
    colorWeights[color] = color === def.original_color ? 0.2 * colorBuffMultiplier : otherColorProb;
  }

  const colors = Object.keys(colorWeights);
  const weights = colors.map((c) => colorWeights[c]);
  return weightedSample(colors, weights, rand);
}

export function sampleMask(
  candidates: Mask[],
  rand: () => number,
  ownedMaskIds: ReadonlySet<string>,
): Mask {
  if (candidates.length === 0) throw new Error("No masks to draw from");
  const weights = candidates.map((m) => (ownedMaskIds.has(m.mask_id) ? 0.2 : 1));
  return weightedSample(candidates, weights, rand);
}

/** Gives a duplicate a few chances to become a mask the player doesn't own. A new mask is kept. */
export function discoveryReroll(
  candidates: Mask[],
  rand: () => number,
  discoveryBonus: number,
  currentMask: Mask,
  ownedMaskIds: ReadonlySet<string>,
): Mask {
  if (!discoveryBonus) return currentMask;
  let selected = currentMask;
  for (let i = 0; i < DISCOVERY_ATTEMPTS_LIMIT && ownedMaskIds.has(selected.mask_id); i += 1) {
    const chance = Math.min(discoveryBonus, DISCOVERY_REROLL_CAP);
    if (rand() >= chance) break;
    const others = candidates.filter((m) => m.mask_id !== selected.mask_id);
    if (others.length === 0) break;
    selected = sampleMask(others, rand, ownedMaskIds);
  }
  return selected;
}

/**
 * Gives a duplicate a chance to become the favorite of its rarity. A new mask is kept.
 * Without a favorite to look for, no number is asked for, so the draw is the same as before.
 */
export function favoriteInstead(
  candidates: Mask[],
  rand: () => number,
  drawn: Mask,
  ownedMaskIds: ReadonlySet<string>,
  search?: Search,
): Mask {
  if (!search || !ownedMaskIds.has(drawn.mask_id)) return drawn;
  const id = favoriteOf(search.favorites, drawn.base_rarity);
  const favorite = candidates.find((m) => m.mask_id === id);
  if (!favorite || favorite === drawn) return drawn;
  const chance = favoriteChance(search.lift, candidates.length);
  return chance > 0 && rand() < chance ? favorite : drawn;
}
