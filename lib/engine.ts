import { randomUUID } from "crypto";
import { computeBuffs, computeBuffsFromUserMasks, noBuffs } from "./buffs";
import {
  BASE_PACK_STORAGE_CAP,
  DISCOVERY_ATTEMPTS_LIMIT,
  DISCOVERY_REROLL_CAP,
  DUPLICATE_ESSENCE,
  GLOBAL_SEED_SALT,
  LEVEL_BASE,
  PACK_UNITS_PER_PACK,
  PACK_UNIT_SECONDS,
  PITY_THRESHOLD,
  RARITY_BASE_PROBS,
} from "./constants";
import { log } from "./logger";
import { compareMaskIds } from "./maskOrder";
import { masks as maskDefs, packs as packDefs } from "./staticData";
import type { GameStore } from "./store/gameStore";
import { prismaStore } from "./store/prismaStore";
import type {
  CollectionMask,
  DrawResultItem,
  Mask,
  OpenResult,
  Rarity,
  User,
  UserMask,
  EquipSlot,
} from "./types";

const db = {
  masks: maskDefs,
  packs: packDefs,
};

function nowSeconds(): number {
  return Math.floor(Date.now() / 1000);
}

function refreshFractionalUnits<
  T extends { fractional_units: number; last_unit_ts: Date },
>(progress: T, timerSpeedBonus: number, maxUnits: number = PACK_UNITS_PER_PACK): T {
  if (PACK_UNIT_SECONDS <= 0) {
    progress.fractional_units = maxUnits;
    progress.last_unit_ts = new Date();
    return progress;
  }

  const current = nowSeconds();
  const last = Math.floor(progress.last_unit_ts.getTime() / 1000);
  const elapsed = Math.max(current - last, 0);
  const speedMultiplier = 1 + timerSpeedBonus;
  const totalUnitsGained = (elapsed * speedMultiplier) / PACK_UNIT_SECONDS;
  const unitsGained = Math.floor(totalUnitsGained);
  if (unitsGained > 0) {
    progress.fractional_units = Math.min(
      progress.fractional_units + unitsGained,
      maxUnits,
    );
    // Set last_unit_ts to the time when the most recent unit was earned
    const newTimestampSeconds =
      last + Math.floor((unitsGained * PACK_UNIT_SECONDS) / speedMultiplier);
    progress.last_unit_ts = new Date(newTimestampSeconds * 1000);
  }
  // If no units were gained, do not update last_unit_ts
  return progress;
}

function getPackStorageCapFromBuffs(buffs: Awaited<ReturnType<typeof computeBuffs>>): number {
  // Storage buffs only count in whole packs.
  // We floor the TOTAL aggregated buff (after TOA/TURAGA multipliers), matching
  // how other buffs aggregate additively before clamping.
  const bonus = Math.floor(buffs.pack_stacking ?? 0);
  return Math.max(BASE_PACK_STORAGE_CAP + bonus, 0);
}

function refreshFractionalUnitsWithCap<
  T extends { fractional_units: number; last_unit_ts: Date },
>(progress: T, timerSpeedBonus: number, capUnits: number): T {
  const maxUnits = Math.max(capUnits, 0);
  if (progress.fractional_units >= maxUnits) {
    progress.fractional_units = maxUnits;
    // Earning is paused at cap: reset the timer so no backlog accrues.
    progress.last_unit_ts = new Date();
    return progress;
  }

  const beforeUnits = progress.fractional_units;
  const beforeTs = progress.last_unit_ts.getTime();
  const refreshed = refreshFractionalUnits(progress, timerSpeedBonus, maxUnits);
  if (refreshed.fractional_units >= maxUnits) {
    refreshed.fractional_units = maxUnits;
    refreshed.last_unit_ts = new Date();
  }

  // If we clamped or gained units, refreshed contains the updated timestamp/units.
  // (Callers decide whether to persist.)
  void beforeUnits;
  void beforeTs;
  return refreshed;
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

function sampleRarityWithPackLuck(bonus: number, rand: () => number): Rarity {
  const scale = 1 + bonus;
  const rare = RARITY_BASE_PROBS.RARE * scale;
  const mythic = RARITY_BASE_PROBS.MYTHIC * scale;
  const common = Math.max(1 - (rare + mythic), 1e-6);
  const weights = [mythic, rare, common];
  return weightedSample(["MYTHIC", "RARE", "COMMON"], weights, rand);
}

function sampleRarityForceRarePlus(bonus: number, rand: () => number): Rarity {
  const rare = RARITY_BASE_PROBS.RARE * (1 + bonus);
  const mythic = RARITY_BASE_PROBS.MYTHIC * (1 + bonus);
  const weights = [mythic, rare];
  return weightedSample(["MYTHIC", "RARE"], weights, rand);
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

export async function openTutorialCommonsOnlyPack(
  guest: boolean,
  userId: string,
  opts?: { seed?: string; pulls?: number },
  store: GameStore = prismaStore,
): Promise<OpenResult> {
  const user = await store.getOrCreateUser(guest, userId);
  const pulls = Math.max(1, Math.min(opts?.pulls ?? 2, 10));

  const userMasks = await store.getUserMasks(user.id);
  const userMaskByMaskId = new Map(
    userMasks.map((m) => [m.mask_id, m] as const),
  );
  const ownedMaskIds = new Set(
    userMasks.filter((m) => m.owned_count > 0).map((m) => m.mask_id),
  );

  const buffs = await noBuffs();
  const seed =
    opts?.seed ??
    `${user.id}-${Date.now()}-${GLOBAL_SEED_SALT}-tutorial-commons-only`;
  const rand = seededRandom(seed);

  // Tutorial pack does not affect daily pack pity/cooldown; we still return the current pity.
  const progress = await store.getUserPackProgress(user.id, "free_daily_v1");
  const pityCounter = progress?.pity_counter ?? 0;

  const results: DrawResultItem[] = [];
  for (let i = 0; i < pulls; i += 1) {
    const rarity: Rarity = "COMMON";

    const exclude = new Set<string>();
    let mask = sampleMaskByRarity(rarity, rand, exclude, ownedMaskIds);
    mask = discoveryReroll(rarity, rand, buffs.discovery, mask, ownedMaskIds);

    let userMask = ensureUserMaskLocal(user.id, mask.mask_id, userMaskByMaskId);
    const color = sampleColor(mask, userMask.unlocked_colors, rand);
    const isNew = userMask.owned_count === 0;
    const rarityKey = mask.base_rarity;

    let essenceAwarded = 0;
    if (!isNew) {
      const baseEssence = DUPLICATE_ESSENCE;
      essenceAwarded = Math.round(baseEssence * (1 + buffs.protodermis));
      userMask.essence += essenceAwarded;
    }

    const levelBefore = userMask.level;
    userMask.owned_count += 1;

    const wasColorNew =
      color !== "standard" && !userMask.unlocked_colors.includes(color);
    if (wasColorNew) {
      userMask.unlocked_colors = addColor(userMask.unlocked_colors, color);
    }

    userMask.last_acquired_at = new Date();
    userMask = applyLeveling(userMask, mask);

    userMaskByMaskId.set(userMask.mask_id, userMask);
    if (userMask.owned_count > 0) ownedMaskIds.add(userMask.mask_id);
    await store.upsertUserMask(userMask);

    await store.appendEvent({
      event_id: randomUUID(),
      user_id: user.id,
      type: "mask_pull",
      payload: {
        mask_id: mask.mask_id,
        rarity,
        color,
        is_new: isNew,
        was_color_new: wasColorNew,
        source: "tutorial_starter_pack",
      },
      timestamp: new Date(),
    });

    results.push({
      mask_id: mask.mask_id,
      name: mask.name,
      rarity,
      color,
      is_new: isNew,
      was_color_new: wasColorNew,
      essence_awarded: essenceAwarded,
      essence_remaining: userMask.essence,
      final_essence_remaining: userMask.essence,
      level_before: levelBefore,
      level_after: userMask.level,
      final_level_after: userMask.level,
      unlocked_colors: userMask.unlocked_colors,
      transparent: mask.transparent,
    });
  }

  const maskStates = new Map<
    string,
    { essence_remaining: number; level_after: number }
  >();
  for (const result of results) {
    const currentUserMask = userMaskByMaskId.get(result.mask_id);
    if (currentUserMask) {
      maskStates.set(result.mask_id, {
        essence_remaining: currentUserMask.essence,
        level_after: currentUserMask.level,
      });
    }
  }
  for (const result of results) {
    const finalState = maskStates.get(result.mask_id);
    if (finalState) {
      result.final_essence_remaining = finalState.essence_remaining;
      result.final_level_after = finalState.level_after;
    }
  }

  await store.appendEvent({
    event_id: randomUUID(),
    user_id: user.id,
    type: "pack_open",
    payload: {
      pack_id: "tutorial_starter_pack_v1",
      seed_policy: "commons_only",
      results,
    },
    timestamp: new Date(),
  });

  return { masks: results, pity_counter: pityCounter };
}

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
  exclude: Set<string>,
  ownedMaskIds: ReadonlySet<string>,
): Mask {
  const candidates = db.masks.filter(
    (m) => m.base_rarity === rarity && !exclude.has(m.mask_id),
  );
  if (candidates.length === 0) {
    throw new Error("No masks available for rarity");
  }
  const weights = candidates.map((m) =>
    ownedMaskIds.has(m.mask_id) ? 0.2 : 1,
  );
  return weightedSample(candidates, weights, rand);
}

function trySampleMaskByRarity(
  rarity: Rarity,
  rand: () => number,
  exclude: Set<string>,
  ownedMaskIds: ReadonlySet<string>,
): Mask | null {
  const candidates = db.masks.filter(
    (m) => m.base_rarity === rarity && !exclude.has(m.mask_id),
  );
  if (candidates.length === 0) return null;
  const weights = candidates.map((m) =>
    ownedMaskIds.has(m.mask_id) ? 0.2 : 1,
  );
  return weightedSample(candidates, weights, rand);
}

function ensureUserMaskLocal(
  userId: string,
  maskId: string,
  userMaskByMaskId: Map<string, UserMask>,
): UserMask {
  const existing = userMaskByMaskId.get(maskId);
  if (existing) return existing;
  const created: UserMask = {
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
  userMaskByMaskId.set(maskId, created);
  return created;
}
function addColor(unlocked: string[], color: string): string[] {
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
    const exclude = new Set<string>([selected.mask_id]);
    const candidate = trySampleMaskByRarity(
      rarity,
      rand,
      exclude,
      ownedMaskIds,
    );
    if (!candidate) break;
    if (!ownedMaskIds.has(candidate.mask_id)) {
      selected = candidate;
      break;
    }
    selected = candidate;
  }
  return selected;
}

export async function openPack(
  guest: boolean,
  userId: string,
  packId: string,
  opts?: { seed?: string },
  store: GameStore = prismaStore,
): Promise<OpenResult> {
  const user = await store.getOrCreateUser(guest, userId);
  return openPackForUser(user, packId, opts, store);
}

export async function openPackForUser(
  user: User,
  packId: string,
  opts?: { seed?: string },
  store: GameStore = prismaStore,
): Promise<OpenResult> {
  const pack = db.packs.find((p) => p.pack_id === packId);
  if (!pack) throw new Error("Pack not found");

  // Pack opens must serialize per user to prevent concurrent double-spends.
  // If the store supports row locking, take it here.
  let progress = await store.lockUserPackProgress(user.id, packId);
  if (!progress) {
    log.warn(
      `[openPack] missing progress row; initializing userId=${user.id} packId=${packId}`,
    );
    progress = {
      user_id: user.id,
      pack_id: packId,
      fractional_units: PACK_UNITS_PER_PACK,
      last_unit_ts: new Date(),
      pity_counter: 0,
      last_pack_claim_ts: null,
    };
    await store.upsertUserPackProgress(progress);

    // Now that it exists, lock it if possible.
    progress = (await store.lockUserPackProgress(user.id, packId)) ?? progress;
  }

  const userMasks = await store.getUserMasks(user.id);
  const userMaskByMaskId = new Map(
    userMasks.map((m) => [m.mask_id, m] as const),
  );
  const ownedMaskIds = new Set(
    userMasks.filter((m) => m.owned_count > 0).map((m) => m.mask_id),
  );

  const buffs = await computeBuffs(user.id, store);
  const packCap = getPackStorageCapFromBuffs(buffs);
  const capUnits = packCap * PACK_UNITS_PER_PACK;
  const refreshed = refreshFractionalUnitsWithCap(
    { ...progress },
    buffs.cd_reduction,
    capUnits,
  );
  if (refreshed.fractional_units < PACK_UNITS_PER_PACK) {
    throw new Error("Pack not ready");
  }

  const seed = opts?.seed ?? `${user.id}-${Date.now()}-${GLOBAL_SEED_SALT}`;
  const rand = seededRandom(seed);

  let pityFlag = refreshed.pity_counter >= PITY_THRESHOLD;
  const results: DrawResultItem[] = [];
  let sawRarePlus = false;

  for (let i = 0; i < pack.masks_per_pack; i += 1) {
    const rarity =
      pityFlag && i === 0
        ? sampleRarityForceRarePlus(buffs.rarity_odds, rand)
        : sampleRarityWithPackLuck(buffs.rarity_odds, rand);
    if (rarity !== "COMMON") sawRarePlus = true;

    const exclude = new Set<string>();
    let mask = sampleMaskByRarity(rarity, rand, exclude, ownedMaskIds);
    mask = discoveryReroll(rarity, rand, buffs.discovery, mask, ownedMaskIds);

    let userMask = ensureUserMaskLocal(user.id, mask.mask_id, userMaskByMaskId);
    const color =
      mask.base_rarity === "MYTHIC"
        ? mask.original_color
        : sampleColor(
            mask,
            userMask.unlocked_colors,
            rand,
            buffs.color_variants,
          );
    const isNew = userMask.owned_count === 0;
    const rarityKey = mask.base_rarity;

    let essenceAwarded = 0;
    if (!isNew) {
      const baseEssence = DUPLICATE_ESSENCE;
      essenceAwarded = Math.round(baseEssence * (1 + buffs.protodermis));
      userMask.essence += essenceAwarded;
    }

    const levelBefore = userMask.level;
    userMask.owned_count += 1;

    const wasColorNew =
      color !== "standard" && !userMask.unlocked_colors.includes(color);
    if (wasColorNew) {
      userMask.unlocked_colors = addColor(userMask.unlocked_colors, color);
    }

    // Enforce single-color-only invariant for MYTHIC masks.
    if (mask.base_rarity === "MYTHIC") {
      if (!mask.original_color) {
        throw new Error(
          `Invariant: MYTHIC mask missing original_color (mask_id=${mask.mask_id})`,
        );
      }
      userMask.unlocked_colors = [mask.original_color];
      userMask.equipped_color = mask.original_color;
    }

    userMask.last_acquired_at = new Date();
    userMask = applyLeveling(userMask, mask);

    userMaskByMaskId.set(userMask.mask_id, userMask);
    if (userMask.owned_count > 0) ownedMaskIds.add(userMask.mask_id);
    await store.upsertUserMask(userMask);

    await store.appendEvent({
      event_id: randomUUID(),
      user_id: user.id,
      type: "mask_pull",
      payload: {
        mask_id: mask.mask_id,
        rarity,
        color,
        is_new: isNew,
        was_color_new: wasColorNew,
      },
      timestamp: new Date(),
    });

    results.push({
      mask_id: mask.mask_id,
      name: mask.name,
      rarity,
      color,
      is_new: isNew,
      was_color_new: wasColorNew,
      essence_awarded: essenceAwarded,
      essence_remaining: userMask.essence,
      final_essence_remaining: userMask.essence,
      level_before: levelBefore,
      level_after: userMask.level,
      final_level_after: userMask.level,
      unlocked_colors: userMask.unlocked_colors,
      transparent: mask.transparent,
    });

    if (pityFlag) pityFlag = false;
  }

  const maskStates = new Map<
    string,
    { essence_remaining: number; level_after: number }
  >();
  for (const result of results) {
    const currentUserMask = userMaskByMaskId.get(result.mask_id);
    if (currentUserMask) {
      maskStates.set(result.mask_id, {
        essence_remaining: currentUserMask.essence,
        level_after: currentUserMask.level,
      });
    }
  }
  for (const result of results) {
    const finalState = maskStates.get(result.mask_id);
    if (finalState) {
      result.final_essence_remaining = finalState.essence_remaining;
      result.final_level_after = finalState.level_after;
    }
  }

  const nextPity = sawRarePlus ? 0 : refreshed.pity_counter + 1;
  const updatedProgress = {
    ...refreshed,
    fractional_units: refreshed.fractional_units - PACK_UNITS_PER_PACK,
    pity_counter: nextPity,
    last_pack_claim_ts: new Date(),
  };
  await store.upsertUserPackProgress(updatedProgress);

  await store.appendEvent({
    event_id: randomUUID(),
    user_id: user.id,
    type: "pack_open",
    payload: { pack_id: pack.pack_id, results },
    timestamp: new Date(),
  });

  return { masks: results, pity_counter: nextPity };
}

export async function packStatus(
  guest: boolean,
  userId: string,
  packId: string,
  store: GameStore = prismaStore,
  opts?: { buffs?: Awaited<ReturnType<typeof computeBuffs>> },
) {
  const user = await store.getOrCreateUser(guest, userId);
  let progress = await store.getUserPackProgress(user.id, packId);
  if (!progress) {
    log.warn(
      `[packStatus] missing progress row; initializing userId=${user.id} packId=${packId}`,
    );
    progress = {
      user_id: user.id,
      pack_id: packId,
      fractional_units: PACK_UNITS_PER_PACK,
      last_unit_ts: new Date(),
      pity_counter: 0,
      last_pack_claim_ts: null,
    };
    await store.upsertUserPackProgress(progress);
  }
  const buffs = opts?.buffs ?? (await computeBuffs(user.id, store));
  const packCap = getPackStorageCapFromBuffs(buffs);
  const capUnits = packCap * PACK_UNITS_PER_PACK;
  const refreshed = refreshFractionalUnitsWithCap(
    { ...progress },
    buffs.cd_reduction,
    capUnits,
  );

  // Persist progress if we realized time-based earnings or if we paused at cap.
  // This is required so users can't accrue a backlog while capped.
  if (
    refreshed.fractional_units !== progress.fractional_units ||
    refreshed.last_unit_ts.getTime() !== progress.last_unit_ts.getTime()
  ) {
    await store.upsertUserPackProgress({ ...progress, ...refreshed });
    progress = { ...progress, ...refreshed };
  }

  if (PACK_UNIT_SECONDS <= 0) {
    const storedPacks = Math.min(
      Math.floor(refreshed.fractional_units / PACK_UNITS_PER_PACK),
      packCap,
    );
    const earningPaused = refreshed.fractional_units >= capUnits;
    return {
      pack_ready: true,
      time_to_ready: 0,
      time_to_next_pack: earningPaused ? null : 0,
      fractional_units: Math.min(refreshed.fractional_units, capUnits),
      pity_counter: refreshed.pity_counter,
      stored_packs: storedPacks,
      pack_cap: packCap,
      earning_paused: earningPaused,
    };
  }

  const timeSince = Math.floor(
    (Date.now() - refreshed.last_unit_ts.getTime()) / 1000,
  );
  const speedMultiplier = 1 + buffs.cd_reduction;
  const unitsNeeded = Math.max(
    PACK_UNITS_PER_PACK - refreshed.fractional_units,
    0,
  );
  const timeToReady =
    Math.max(
      Math.ceil((unitsNeeded * PACK_UNIT_SECONDS) / speedMultiplier),
      0,
    ) - timeSince;
  const storedPacks = Math.floor(refreshed.fractional_units / PACK_UNITS_PER_PACK);
  const earningPaused = refreshed.fractional_units >= capUnits;

  const nextPackTargetUnits = Math.min(storedPacks + 1, packCap) * PACK_UNITS_PER_PACK;
  const unitsNeededNextPack = Math.max(nextPackTargetUnits - refreshed.fractional_units, 0);
  const timeToNextPack =
    Math.max(
      Math.ceil((unitsNeededNextPack * PACK_UNIT_SECONDS) / speedMultiplier),
      0,
    ) - timeSince;

  const result = {
    pack_ready: storedPacks >= 1,
    time_to_ready: storedPacks >= 1 ? 0 : timeToReady,
    time_to_next_pack: earningPaused ? null : Math.max(timeToNextPack, 0),
    fractional_units: refreshed.fractional_units,
    pity_counter: refreshed.pity_counter,
    stored_packs: storedPacks,
    pack_cap: packCap,
    earning_paused: earningPaused,
  };
  return result;
}

export async function mePayload(
  kanohiId: boolean,
  userId: string,
  store: GameStore = prismaStore,
) {
  const user = await store.getOrCreateUser(kanohiId, userId);
  if (!user) throw new Error("User not found");
  // Ensure user exists before upserting pack progress
  const buffs = await computeBuffs(user.id, store);
  const status = await packStatus(kanohiId, userId, "free_daily_v1", store, {
    buffs,
  });
  const userMasks = await store.getUserMasks(user.id);

  // Ensure MYTHIC masks are never exposed in a colorless/"standard" state.
  const defById = new Map(db.masks.map((m) => [m.mask_id, m] as const));
  const normalizedUserMasks = userMasks.map((um) => {
    const def = defById.get(um.mask_id);
    if (def?.base_rarity !== "MYTHIC") return um;
    return {
      ...um,
      unlocked_colors: def.original_color ? [def.original_color] : [],
      equipped_color: def.original_color ?? um.equipped_color,
    };
  });

  const equipped = normalizedUserMasks
    .filter((m) => m.equipped_slot !== "NONE")
    .map(({ user_id: _userId, ...mask }) => mask);
  const unlockedColors: Record<string, string[]> = {};
  normalizedUserMasks.forEach((m) => {
    unlockedColors[m.mask_id] = m.unlocked_colors;
  });

  const collection: CollectionMask[] = normalizedUserMasks
    .map((um) => {
      const def = defById.get(um.mask_id);
      return {
        mask_id: um.mask_id,
        name: def?.name ?? um.mask_id,
        generation: def?.generation ?? 1,
        rarity: def?.base_rarity ?? "COMMON",
        level: um.level,
        essence: um.essence,
        owned_count: um.owned_count,
        equipped_slot: um.equipped_slot,
        unlocked_colors: um.unlocked_colors,
        equipped_color: um.equipped_color,
        transparent: def?.transparent,
        buff_type: def?.buff_type ?? "VISUAL",
        buff_base_value: def?.buff_base_value ?? 0,
        description: def?.description ?? "",
        origin: def?.origin ?? "",
        offsetY: def?.maskOffsetY ?? 0,
      };
    })
    .sort((a, b) => compareMaskIds(a.mask_id, b.mask_id));

  return {
    user: { created_at: user.created_at },
    equipped,
    total_buffs: buffs,
    next_pack_ready_in_seconds: status.time_to_ready,
    fractional_units: status.fractional_units,
    unlocked_colors: unlockedColors,
    collection,
    color_availability: calculateColorAvailability(normalizedUserMasks),
  };
}

const MASK_IDS_BY_COLOR: ReadonlyMap<string, readonly string[]> = (() => {
  const out = new Map<string, string[]>();
  for (const mask of db.masks) {
    const colors = getAvailableColors(
      mask.base_rarity,
      mask.generation,
      mask.original_color,
    );
    for (const color of colors) {
      const existing = out.get(color);
      if (existing) existing.push(mask.mask_id);
      else out.set(color, [mask.mask_id]);
    }
  }
  return out;
})();

function calculateColorAvailability(
  userMasks: UserMask[],
): Record<string, { owned: number; available: number }> {
  const userMaskById = new Map(userMasks.map((um) => [um.mask_id, um] as const));
  const colorStats: Record<string, { owned: number; available: number }> = {};

  for (const [color, maskIds] of Array.from(MASK_IDS_BY_COLOR.entries())) {
    let owned = 0;
    for (const maskId of maskIds) {
      const um = userMaskById.get(maskId);
      if (um?.unlocked_colors.includes(color)) owned += 1;
    }
    colorStats[color] = { owned, available: maskIds.length };
  }

  return colorStats;
}

export async function equipMask(
  guest: boolean,
  userId: string,
  maskId: string,
  slot: EquipSlot,
  store: GameStore = prismaStore,
  opts?: { confirm_pack_trim?: boolean },
) {
  const user = await store.getOrCreateUser(guest, userId);
  const target = await store.getUserMask(user.id, maskId);
  if (!target) throw new Error("User does not own mask");

  const maskDef = db.masks.find((m) => m.mask_id === maskId);
  if (!maskDef) throw new Error("Mask definition not found");

  // Legendary (MYTHIC) masks must not be equipped in a colorless state.
  if (maskDef.base_rarity === "MYTHIC" && slot !== "NONE") {
    if (!maskDef.original_color) {
      throw new Error(
        `Invariant: MYTHIC mask missing original_color (mask_id=${maskId})`,
      );
    }
    if (target.equipped_color !== maskDef.original_color) {
      throw new Error(
        "Legendary masks must be equipped in their original color.",
      );
    }
  }

  // If this equip action could reduce pack storage, enforce confirmation and
  // keep pack progress consistent with the new cap.
  // Today, only the daily pack exists; this logic is scoped to it.
  const PACK_ID = "free_daily_v1";

  // Load current state.
  const masks = await store.getUserMasks(user.id);
  const currentBuffs = computeBuffsFromUserMasks(masks);
  const currentCap = getPackStorageCapFromBuffs(currentBuffs);
  const currentCapUnits = currentCap * PACK_UNITS_PER_PACK;

  // Lock progress so cap checks + trimming serialize with pack opens.
  let progress = await store.lockUserPackProgress(user.id, PACK_ID);
  if (!progress) {
    progress = {
      user_id: user.id,
      pack_id: PACK_ID,
      fractional_units: PACK_UNITS_PER_PACK,
      last_unit_ts: new Date(),
      pity_counter: 0,
      last_pack_claim_ts: null,
    };
    await store.upsertUserPackProgress(progress);
    progress = (await store.lockUserPackProgress(user.id, PACK_ID)) ?? progress;
  }

  // Safety: clamp any legacy overfill to the current cap before proceeding.
  if (progress.fractional_units > currentCapUnits) {
    progress = {
      ...progress,
      fractional_units: currentCapUnits,
      last_unit_ts: new Date(),
    };
    await store.upsertUserPackProgress(progress);
  }

  const storedPacks = Math.floor(progress.fractional_units / PACK_UNITS_PER_PACK);

  // Simulate the post-equip mask layout to compute the new cap.
  const simulated = masks.map((m) => ({ ...m }));

  // Clear slot occupancy if another mask is there.
  if (slot !== "NONE") {
    for (const m of simulated) {
      if (m.equipped_slot === slot && m.mask_id !== maskId) {
        m.equipped_slot = "NONE";
      }
    }
  }

  // Apply the target slot.
  for (const m of simulated) {
    if (m.mask_id === maskId) {
      m.equipped_slot = slot;
    }
  }

  const nextBuffs = computeBuffsFromUserMasks(simulated);
  const nextCap = getPackStorageCapFromBuffs(nextBuffs);
  const nextCapUnits = nextCap * PACK_UNITS_PER_PACK;

  if (storedPacks > nextCap && !opts?.confirm_pack_trim) {
    const excess = storedPacks - nextCap;
    throw Object.assign(
      new Error(
        `Removing this mask reduces your pack storage to ${nextCap}. You currently have ${storedPacks} packs stored. Confirm to lose ${excess} pack${excess === 1 ? "" : "s"}.`,
      ),
      {
        statusCode: 409,
        extra: {
          code: "PACK_STORAGE_TRIM_CONFIRM",
          stored_packs: storedPacks,
          next_pack_cap: nextCap,
          excess_packs: excess,
        },
      },
    );
  }

  // clear slot occupancy if another mask is there
  if (slot !== "NONE") {
    await Promise.all(
      masks
        .filter((m) => m.equipped_slot === slot && m.mask_id !== maskId)
        .map(async (m) => {
          await store.upsertUserMask({ ...m, equipped_slot: "NONE" });
        }),
    );
  }

  target.equipped_slot = slot;
  await store.upsertUserMask(target);

  // If confirmed and we are now over the new cap, trim units down to the new cap.
  // This may discard partial progress above the cap, which is expected: earning
  // is paused at cap and should not accumulate.
  if (progress.fractional_units > nextCapUnits) {
    await store.upsertUserPackProgress({
      ...progress,
      fractional_units: nextCapUnits,
      last_unit_ts: new Date(),
    });

    await store.appendEvent({
      event_id: randomUUID(),
      user_id: user.id,
      type: "pack_trim",
      payload: {
        pack_id: PACK_ID,
        next_pack_cap: nextCap,
      },
      timestamp: new Date(),
    });
  }

  await store.appendEvent({
    event_id: randomUUID(),
    user_id: user.id,
    type: "equip",
    payload: { mask_id: maskId, slot },
    timestamp: new Date(),
  });
  return target;
}

export async function setMaskColor(
  guest: boolean,
  userId: string,
  maskId: string,
  color: string,
  store: GameStore = prismaStore,
) {
  const user = await store.getOrCreateUser(guest, userId);
  const target = await store.getUserMask(user.id, maskId);
  if (!target) throw new Error("User does not own mask");

  // Get the mask definition
  const maskDef = db.masks.find((m) => m.mask_id === maskId);
  if (!maskDef) throw new Error("Mask definition not found");

  // Mythic masks can only use their original color
  if (maskDef.base_rarity === "MYTHIC") {
    if (color !== maskDef.original_color) {
      throw new Error("Mythic masks can only be their original color");
    }

    target.unlocked_colors = [maskDef.original_color];
    target.equipped_color = maskDef.original_color;
    await store.upsertUserMask(target);
    await store.appendEvent({
      event_id: randomUUID(),
      user_id: user.id,
      type: "color_change",
      payload: { mask_id: maskId, color: target.equipped_color },
      timestamp: new Date(),
    });
    return target;
  }

  // Verify the color is unlocked
  if (!target.unlocked_colors.includes(color) && color !== "standard") {
    throw new Error("Color not unlocked");
  }

  target.equipped_color = color;
  await store.upsertUserMask(target);
  await store.appendEvent({
    event_id: randomUUID(),
    user_id: user.id,
    type: "color_change",
    payload: { mask_id: maskId, color },
    timestamp: new Date(),
  });
  return target;
}