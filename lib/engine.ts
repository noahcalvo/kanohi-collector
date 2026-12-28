import { randomUUID } from "crypto";
import { companyPowers, noBuffs } from "./buffs";
import {
  DAILY_PACK_ID,
  DISCOVERY_ATTEMPTS_LIMIT,
  DISCOVERY_REROLL_CAP,
  DUPLICATE_ESSENCE,
  GLOBAL_SEED_SALT,
  LEVEL_BASE,
  LOOK_GONE,
  LOOK_GONE_LINE,
  PACK_NOT_READY,
  PACK_UNITS_PER_PACK,
  PACK_UNIT_SECONDS,
  PITY_THRESHOLD,
  RARITY_BASE_PROBS,
} from "./constants";
import { log } from "./logger";
import { getAvailableColors } from "./maskColors";
import { compareMaskIds } from "./maskOrder";
import { describeLook, isLook } from "./packs/look";
import { packCap, settleTimer } from "./packTimer";
import { masks as maskDefs, packs as packDefs } from "./staticData";
import type { GameStore } from "./store/gameStore";
import { prismaStore } from "./store/prismaStore";
import { pendingScenes } from "./story/scenes";
import { syncStory } from "./story/sync";
import type {
  BuffTotals,
  CollectionMask,
  DrawResultItem,
  LookChoice,
  Mask,
  MePayload,
  OpenResult,
  PackAnswer,
  Rarity,
  User,
  UserMask,
  Worn,
} from "./types";

const db = {
  masks: maskDefs,
  packs: packDefs,
};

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

export async function openTutorialCommonsOnlyPack(
  guest: boolean,
  userId: string,
  opts?: { seed?: string; pulls?: number },
  store: GameStore = prismaStore,
): Promise<OpenResult> {
  const user = await store.getOrCreateUser(guest, userId);
  const pulls = Math.max(1, Math.min(opts?.pulls ?? 2, 10));

  await syncStory(user.id, store);
  // Tutorial pack does not affect daily pack pity/cooldown; we still return the current pity.
  const progress = await store.lockUserPackProgress(user.id, DAILY_PACK_ID);
  const pityCounter = progress?.pity_counter ?? 0;

  const userMasks = await store.getUserMasks(user.id);
  const userMaskByMaskId = new Map(
    userMasks.map((m) => [m.mask_id, m] as const),
  );
  const ownedMaskIds = new Set(
    userMasks.filter((m) => m.owned_count > 0).map((m) => m.mask_id),
  );

  const buffs = noBuffs();
  const seed =
    opts?.seed ??
    `${user.id}-${Date.now()}-${GLOBAL_SEED_SALT}-tutorial-commons-only`;
  const rand = seededRandom(seed);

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
      offsetY: mask.maskOffsetY,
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

  await syncStory(user.id, store, results.map(asWorn));

  return { masks: results, pity_counter: pityCounter };
}

/** Gives the Great Mask chosen in the tutorial, which brings its Toa. */
export async function grantStarterMask(
  userId: string,
  { mask_id, color }: Worn,
  store: GameStore,
): Promise<void> {
  await syncStory(userId, store);
  await store.lockUserPackProgress(userId, DAILY_PACK_ID);
  const mask = ensureUserMaskLocal(
    userId,
    mask_id,
    new Map((await store.getUserMasks(userId)).map((m) => [m.mask_id, m] as const)),
  );
  await store.upsertUserMask({
    ...mask,
    owned_count: mask.owned_count + 1,
    unlocked_colors: addColor(mask.unlocked_colors, color),
    equipped_color: color,
    last_acquired_at: new Date(),
  });
  await syncStory(userId, store, [{ mask_id, color }]);
}

function asWorn({ mask_id, color }: DrawResultItem): Worn {
  return { mask_id, color };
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
  const answer = await openPackForUser(user, packId, opts, store);
  if (isLook(answer)) throw new Error("Got a look without asking for one");
  return answer;
}

/** Which masks a pack holds. Their colors aren't drawn until it's opened. */
function pickMasks(
  count: number,
  guaranteed: boolean,
  buffs: BuffTotals,
  owned: ReadonlySet<string>,
  rand: () => number,
): Mask[] {
  const ownedByThen = new Set(Array.from(owned));
  return Array.from({ length: count }, (_, i) => {
    const rarity =
      guaranteed && i === 0
        ? sampleRarityForceRarePlus(buffs.rarity_odds, rand)
        : sampleRarityWithPackLuck(buffs.rarity_odds, rand);
    const drawn = sampleMaskByRarity(rarity, rand, new Set<string>(), ownedByThen);
    const mask = discoveryReroll(rarity, rand, buffs.discovery, drawn, ownedByThen);
    // By the next one, the player has this one.
    ownedByThen.add(mask.mask_id);
    return mask;
  });
}

/**
 * Opens a pack. If `canLook`, an Akaku may answer with a look inside instead, which spends
 * nothing and waits until a `choice` is made about it. Without `canLook`, whatever is waiting
 * is opened: a page from before looks couldn't show one.
 */
export async function openPackForUser(
  user: User,
  packId: string,
  opts?: { seed?: string; canLook?: boolean; choice?: LookChoice },
  store: GameStore = prismaStore,
): Promise<PackAnswer> {
  const pack = db.packs.find((p) => p.pack_id === packId);
  if (!pack) throw new Error("Pack not found");

  // Before the lock, as a first visit settles the timer.
  await syncStory(user.id, store);

  // Pack opens must serialize per user to prevent concurrent double-spends.
  // If the store supports row locking, take it here. Everything the draw needs
  // is read after it, so a change of masks can't leave us with old powers.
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

  const waiting = await store.getWaitingLook(user.id, packId);
  const choice = opts?.choice;
  // The pack may have been opened on another device, and a newer look may have come since.
  if (choice && (waiting.length === 0 || choice.mask_ids.join() !== waiting.join())) {
    throw Object.assign(new Error(LOOK_GONE_LINE), {
      statusCode: 409,
      extra: { code: LOOK_GONE },
    });
  }

  const company = await store.getCompany(user.id);
  const buffs = companyPowers(company, userMasks);
  const refreshed = settleTimer(progress, buffs);
  if (refreshed.fractional_units < PACK_UNITS_PER_PACK) {
    throw Object.assign(new Error("Pack not ready"), {
      statusCode: 400,
      extra: { code: PACK_NOT_READY },
    });
  }

  const seed = opts?.seed ?? `${user.id}-${Date.now()}-${GLOBAL_SEED_SALT}`;
  const rand = seededRandom(seed);

  if (waiting.length > 0 && opts?.canLook && !choice) {
    return { look: describeLook(waiting, company, userMasks) };
  }

  const pick = () =>
    pickMasks(
      pack.masks_per_pack,
      refreshed.pity_counter >= PITY_THRESHOLD,
      buffs,
      ownedMaskIds,
      rand,
    );

  if (waiting.length === 0 && opts?.canLook && rand() < buffs.inspection) {
    const found = pick().map((mask) => mask.mask_id);
    await store.saveWaitingLook(user.id, packId, found);
    return { look: describeLook(found, company, userMasks) };
  }

  const inside =
    waiting.length > 0 && choice?.action !== "swap"
      ? waiting.map((id) => db.masks.find((m) => m.mask_id === id)!)
      : pick();
  if (waiting.length > 0) await store.saveWaitingLook(user.id, packId, []);
  if (choice) {
    await store.appendEvent({
      event_id: randomUUID(),
      user_id: user.id,
      type: "pack_choice",
      payload: { ...choice },
      timestamp: new Date(),
    });
  }

  const results: DrawResultItem[] = [];
  const sawRarePlus = inside.some((mask) => mask.base_rarity !== "COMMON");

  for (const mask of inside) {
    const rarity = mask.base_rarity;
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
      offsetY: mask.maskOffsetY,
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

  const nextPity = sawRarePlus ? 0 : refreshed.pity_counter + 1;
  const updatedProgress = {
    ...refreshed,
    fractional_units: refreshed.fractional_units - PACK_UNITS_PER_PACK,
    pity_counter: nextPity,
    last_pack_claim_ts: new Date(),
  };
  await store.upsertUserPackProgress(updatedProgress);
  await syncStory(user.id, store, results.map(asWorn));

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
  opts?: { buffs?: BuffTotals },
) {
  const user = await store.getOrCreateUser(guest, userId);
  // Before the timer is read, as a first visit settles it.
  const buffs = opts?.buffs ?? (await powersOf(user.id, store));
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
  const cap = packCap(buffs);
  const refreshed = settleTimer(progress, buffs);

  // Persist progress if we realized time-based earnings or if we paused at cap.
  // This is required so users can't accrue a backlog while capped.
  if (
    refreshed.fractional_units !== progress.fractional_units ||
    refreshed.last_unit_ts.getTime() !== progress.last_unit_ts.getTime()
  ) {
    await store.upsertUserPackProgress({ ...progress, ...refreshed });
    progress = { ...progress, ...refreshed };
  }

  const units = refreshed.fractional_units;
  const storedPacks = Math.floor(units / PACK_UNITS_PER_PACK);
  const earningPaused = units >= cap * PACK_UNITS_PER_PACK;
  const secondsToNextPack = () => {
    const unitsNeeded = (storedPacks + 1) * PACK_UNITS_PER_PACK - units;
    const wait = Math.ceil((unitsNeeded * PACK_UNIT_SECONDS) / (1 + buffs.cd_reduction));
    const waited = Math.floor((Date.now() - refreshed.last_unit_ts.getTime()) / 1000);
    return Math.max(wait - waited, 0);
  };

  return {
    pack_ready: storedPacks >= 1,
    time_to_ready: storedPacks >= 1 ? 0 : secondsToNextPack(),
    time_to_next_pack: earningPaused ? null : secondsToNextPack(),
    fractional_units: units,
    pity_counter: refreshed.pity_counter,
    stored_packs: storedPacks,
    pack_cap: cap,
    earning_paused: earningPaused,
  };
}

async function powersOf(userId: string, store: GameStore): Promise<BuffTotals> {
  const { company, masks } = await syncStory(userId, store);
  return companyPowers(company, masks);
}

export async function mePayload(
  kanohiId: boolean,
  userId: string,
  store: GameStore = prismaStore,
): Promise<MePayload> {
  const user = await store.getOrCreateUser(kanohiId, userId);
  if (!user) throw new Error("User not found");
  // Ensure user exists before upserting pack progress
  const { masks: userMasks, company, entries } = await syncStory(user.id, store);
  const buffs = companyPowers(company, userMasks);
  const status = await packStatus(kanohiId, userId, DAILY_PACK_ID, store, { buffs });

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
    company,
    scenes: pendingScenes(entries),
    // A page opened before the company arrived still reads this.
    equipped: [],
    total_buffs: buffs,
    next_pack_ready_in_seconds: status.time_to_ready,
    fractional_units: status.fractional_units,
    unlocked_colors: unlockedColors,
    collection,
  };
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