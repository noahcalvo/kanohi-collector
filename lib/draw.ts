import { randomUUID } from "crypto";
import {
  DISCOVERY_ATTEMPTS_LIMIT,
  DISCOVERY_REROLL_CAP,
  DUPLICATE_ESSENCE,
  LEVEL_BASE,
  RARITY_BASE_PROBS,
} from "./constants";
import { masks as maskDefs } from "./staticData";
import type { GameStore } from "./store/gameStore";
import type { BuffTotals, DrawResultItem, Mask, Rarity, UserMask } from "./types";

/** What one mask in a pack can turn out to be. */
export type Odds = "normal" | "rare-or-better" | "common";

/**
 * Draws one mask for each of the `odds`, and saves the masks and their events.
 * The caller holds the player's lock, and read their masks after taking it.
 */
export async function drawMasks(
  store: GameStore,
  {
    userId,
    masks,
    powers,
    odds,
    seed,
    source,
  }: {
    userId: string;
    masks: UserMask[];
    powers: BuffTotals;
    odds: Odds[];
    seed: string;
    source?: string;
  },
): Promise<DrawResultItem[]> {
  const rand = seededRandom(seed);
  const byId = new Map(masks.map((m) => [m.mask_id, m] as const));
  const ownedIds = new Set(masks.filter((m) => m.owned_count > 0).map((m) => m.mask_id));
  const results: DrawResultItem[] = [];

  for (const chance of odds) {
    const rarity = sampleRarity(chance, powers.rarity_odds, rand);
    const def = discoveryReroll(
      rarity,
      rand,
      powers.discovery,
      sampleMaskByRarity(rarity, rand, ownedIds),
      ownedIds,
    );
    const before = byId.get(def.mask_id) ?? newUserMask(userId, def.mask_id);
    const color = sampleColor(def, before.unlocked_colors, rand, powers.color_variants);
    const isNew = before.owned_count === 0;
    const wasColorNew = color !== "standard" && !before.unlocked_colors.includes(color);
    const essenceAwarded = isNew ? 0 : Math.round(DUPLICATE_ESSENCE * (1 + powers.protodermis));

    const after = applyLeveling(
      {
        ...before,
        owned_count: before.owned_count + 1,
        essence: before.essence + essenceAwarded,
        last_acquired_at: new Date(),
        // A Mythic only ever has its own color.
        ...(def.base_rarity === "MYTHIC"
          ? { unlocked_colors: [color], equipped_color: color }
          : { unlocked_colors: wasColorNew ? addColor(before.unlocked_colors, color) : before.unlocked_colors }),
      },
      def,
    );
    byId.set(def.mask_id, after);
    ownedIds.add(def.mask_id);
    await store.upsertUserMask(after);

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
    });
  }

  // The same mask can come twice in one pack.
  return results.map((result) => {
    const { essence, level } = byId.get(result.mask_id)!;
    return { ...result, final_essence_remaining: essence, final_level_after: level };
  });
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

function applyLeveling(mask: UserMask, def: Mask): UserMask {
  const base = LEVEL_BASE;
  const maxLevel = def.max_level;
  while (mask.level < maxLevel) {
    const cost = base * mask.level;
    if (mask.essence < cost) break;
    mask.essence -= cost;
    mask.level += 1;
  }
  return mask;
}

function seededRandom(seed: string): () => number {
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

function sampleRarity(odds: Odds, bonus: number, rand: () => number): Rarity {
  // Uses no random number, so the seeds of old tutorial packs still give the same masks.
  if (odds === "common") return "COMMON";
  const scale = 1 + bonus;
  const rare = RARITY_BASE_PROBS.RARE * scale;
  const mythic = RARITY_BASE_PROBS.MYTHIC * scale;
  if (odds === "rare-or-better") return weightedSample(["MYTHIC", "RARE"], [mythic, rare], rand);
  const common = Math.max(1 - (rare + mythic), 1e-6);
  return weightedSample(["MYTHIC", "RARE", "COMMON"], [mythic, rare, common], rand);
}

const COLOR_PALETTES_BY_SET_AND_RARITY: Record<
  string,
  Record<Rarity, string[]>
> = {
  "1": {
    COMMON: [
      "standard",
      "orange",
      "perriwinkle",
      "lime",
      "tan",
      "light gray",
      "dark gray",
    ],
    RARE: ["standard", "red", "blue", "green", "brown", "white", "black"],
    MYTHIC: [],
  },
};

const DEFAULT_COLORS_BY_RARITY: Record<Rarity, string[]> = {
  COMMON: [
    "standard",
    "orange",
    "perriwinkle",
    "lime",
    "tan",
    "light gray",
    "dark gray",
  ],
  RARE: ["standard", "red", "blue", "green", "brown", "white", "black"],
  MYTHIC: [],
};

// available colors depend on rarity and set id
export function getAvailableColors(
  rarity: Rarity,
  setId: number,
  originalColor?: string,
): string[] {
  // MYTHIC masks are single-color only: their original color.
  if (rarity === "MYTHIC") {
    return originalColor ? [originalColor] : [];
  }

  const setPalette = COLOR_PALETTES_BY_SET_AND_RARITY[setId]?.[rarity];

  const palette = setPalette?.length ? setPalette : DEFAULT_COLORS_BY_RARITY[rarity];
  // A mask can always unlock the color it was originally worn in.
  if (originalColor && !palette.includes(originalColor)) {
    return [...palette, originalColor];
  }
  return palette;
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

  // Build weights for the unlock mechanic:
  // - Original color gets 20%
  // - Remaining colors split the other 20%
  // - Standard gets 60%
  // Color variant bonus increases chance to get non-standard colors
  // Max bonus is 100% increase (i.e., double the chance)
  const colorWeights: Record<string, number> = {};
  const numRemaining = remainingColors.length;
  const colorBuffMultiplier = 1 + colorVariantBonus;
  const otherColorProb = 0.2 * colorBuffMultiplier / numRemaining;

  colorWeights["standard"] = 0.6 - (0.4 * colorVariantBonus);
  for (const color of remainingColors) {
    colorWeights[color] = color === def.original_color ? 0.2 * colorBuffMultiplier : otherColorProb;
  }

  const colors = Object.keys(colorWeights);
  const weights = colors.map((c) => colorWeights[c]);
  return weightedSample(colors, weights, rand);
}

function sampleMaskByRarity(
  rarity: Rarity,
  rand: () => number,
  ownedMaskIds: ReadonlySet<string>,
): Mask {
  const mask = trySampleMaskByRarity(rarity, rand, ownedMaskIds);
  if (!mask) throw new Error("No masks available for rarity");
  return mask;
}

function trySampleMaskByRarity(
  rarity: Rarity,
  rand: () => number,
  ownedMaskIds: ReadonlySet<string>,
  except?: string,
): Mask | null {
  const candidates = maskDefs.filter((m) => m.base_rarity === rarity && m.mask_id !== except);
  if (candidates.length === 0) return null;
  const weights = candidates.map((m) => (ownedMaskIds.has(m.mask_id) ? 0.2 : 1));
  return weightedSample(candidates, weights, rand);
}

function discoveryReroll(
  rarity: Rarity,
  rand: () => number,
  discoveryBonus: number,
  currentMask: Mask,
  ownedMaskIds: ReadonlySet<string>,
): Mask {
  if (!discoveryBonus) return currentMask;
  let selected = currentMask;
  for (let i = 0; i < DISCOVERY_ATTEMPTS_LIMIT; i += 1) {
    const chance = Math.min(discoveryBonus, DISCOVERY_REROLL_CAP);
    if (rand() >= chance) break;
    const candidate = trySampleMaskByRarity(rarity, rand, ownedMaskIds, selected.mask_id);
    if (!candidate) break;
    selected = candidate;
    if (!ownedMaskIds.has(candidate.mask_id)) break;
  }
  return selected;
}
