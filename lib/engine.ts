import { randomUUID } from "crypto";
import { companyPowers, noBuffs } from "./buffs";
import { yourColors } from "./company/rules";
import {
  DAILY_PACK_ID,
  FRIEND_PACK_ID,
  GIFT_PACK_IDS,
  GLOBAL_SEED_SALT,
  LOOK_GONE,
  LOOK_GONE_LINE,
  NO_GIFT,
  NO_TIME,
  PACK_NOT_READY,
  PACK_UNITS_PER_PACK,
  PACK_UNIT_SECONDS,
  PITY_THRESHOLD,
  TIME_PACK_ID,
} from "./constants";
import {
  addColor,
  newUserMask,
  openMasks,
  pickMasks,
  seededRandom,
  type Odds,
  type Search,
} from "./draw";
import { pickLocalMasks, type Found } from "./exploration/pick";
import { canExplore, regionOf } from "./exploration/regions";
import { isFinished, missingIn, type Visit } from "./exploration/rules";
import { LITTLE_SHOP, favoriteLift, readFavorites } from "./favorites";
import { friendPackId, friendPackKey } from "./friends/packs";
import { log } from "./logger";
import { compareMaskIds } from "./maskOrder";
import { describeLook, isLook } from "./packs/look";
import { packCap, settleTimer } from "./packTimer";
import { masks as maskDefs, packs as packDefs } from "./staticData";
import type { GameStore } from "./store/gameStore";
import { prismaStore } from "./store/prismaStore";
import { waitingGifts, writtenEntries } from "./story/chronicle";
import { giftOf } from "./story/entries";
import { RESTING_MS, advanceFerry, appointment } from "./story/ferry";
import { waitingLessons } from "./story/lessons";
import { hiddenColors } from "./story/memories";
import { advanceMemories, advanceShop, nextMemory } from "./story/memoryTurns";
import { SOUND, allyFor, crabPacksOpened } from "./story/milestones";
import { pendingScenes } from "./story/scenes";
import { SHRINE, findShrine } from "./story/shrine";
import { syncStory, type Story } from "./story/sync";
import { heldSince, timeCalls } from "./timeCalls";
import type {
  BuffTotals,
  CollectionMask,
  CompanyMember,
  DrawResultItem,
  LookChoice,
  MePayload,
  OpenResult,
  PackAnswer,
  StoryEntry,
  TimeCalls,
  User,
  UserMask,
  UserPackProgress,
  Worn,
} from "./types";

/** The event that spends a use of Vahi. */
const TIME_CALL = "time_call";

const db = {
  masks: maskDefs,
  packs: packDefs,
};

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

  const seed =
    opts?.seed ??
    `${user.id}-${Date.now()}-${GLOBAL_SEED_SALT}-tutorial-commons-only`;
  const rand = seededRandom(seed);
  const powers = noBuffs();
  const masks = await store.getUserMasks(user.id);
  const results = await openMasks(store, {
    userId: user.id,
    masks,
    powers,
    inside: pickMasks(Array.from({ length: pulls }, () => "common"), powers, masks, rand),
    rand,
    source: "tutorial_starter_pack",
  });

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
  const mask = (await store.getUserMask(userId, mask_id)) ?? newUserMask(userId, mask_id);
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
  const progress = await lockProgress(user.id, packId, store);

  const userMasks = await store.getUserMasks(user.id);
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

  const visit = await visitOf(user.id, userMasks, store);
  const describe = (ids: string[]) => describeLook(ids, company, userMasks, visit?.region);
  if (waiting.length > 0 && opts?.canLook && !choice) {
    return { look: describe(waiting) };
  }

  const rand = seededRandom(opts?.seed ?? `${user.id}-${Date.now()}-${GLOBAL_SEED_SALT}`);
  const odds = oddsOf(pack.masks_per_pack, refreshed.pity_counter);
  const search = await searchOf(user.id, company, userMasks, store);
  const pick = () => pickFor(visit, odds, buffs, userMasks, rand, search);

  if (waiting.length === 0 && opts?.canLook && rand() < buffs.inspection) {
    const found = pick();
    const ids = found.map(({ mask }) => mask.mask_id);
    await store.saveWaitingLook(user.id, packId, ids, found.map(({ promised }) => promised));
    return { look: describe(ids) };
  }

  const inside =
    waiting.length > 0 && choice?.action !== "swap"
      ? await keptLook(user.id, packId, waiting, store)
      : pick();
  if (waiting.length > 0) await store.saveWaitingLook(user.id, packId, []);
  else await store.clearStrayPromises(user.id, packId);
  if (choice) {
    await store.appendEvent({
      event_id: randomUUID(),
      user_id: user.id,
      type: "pack_choice",
      payload: { ...choice },
      timestamp: new Date(),
    });
  }

  const results = await openMasks(store, {
    userId: user.id,
    masks: userMasks,
    powers: buffs,
    inside: inside.map(({ mask }) => mask),
    promised: inside.map(({ promised }) => promised),
    visit,
    rand,
    // Read under the lock, like the masks.
    hidden: hiddenColors(await store.getStoryEntries(user.id)),
    favorites: search.favorites,
  });

  const nextPity = pityAfter(results, refreshed.pity_counter);
  const updatedProgress = {
    ...refreshed,
    fractional_units: refreshed.fractional_units - PACK_UNITS_PER_PACK,
    pity_counter: nextPity,
    last_pack_claim_ts: new Date(),
  };
  await store.upsertUserPackProgress(updatedProgress);
  await syncStory(user.id, store, results.map(asWorn));
  await advanceFerry(user.id, store);
  await advanceShop(user.id, store);
  await advanceMemories(user.id, store);

  await store.appendEvent({
    event_id: randomUUID(),
    user_id: user.id,
    type: "pack_open",
    payload: { pack_id: pack.pack_id, ...foundIn(visit), results },
    timestamp: new Date(),
  });

  return { masks: results, pity_counter: nextPity };
}

/** The lock every open of this player waits for, and the timer behind it, made if it's missing. */
async function lockProgress(
  userId: string,
  packId: string,
  store: GameStore,
): Promise<UserPackProgress> {
  const locked = await store.lockUserPackProgress(userId, packId);
  if (locked) return locked;
  log.warn(`[lockProgress] missing progress row; initializing userId=${userId} packId=${packId}`);
  const progress = {
    user_id: userId,
    pack_id: packId,
    fractional_units: PACK_UNITS_PER_PACK,
    last_unit_ts: new Date(),
    pity_counter: 0,
    last_pack_claim_ts: null,
  };
  await store.upsertUserPackProgress(progress);
  // Now that it exists, lock it if possible.
  return (await store.lockUserPackProgress(userId, packId)) ?? progress;
}

/**
 * The region a stored or called pack is found in, or undefined for the whole island. The caller
 * holds the lock, and hasn't opened anything yet: a village this pack finishes counts from the next.
 */
async function visitOf(
  userId: string,
  masks: UserMask[],
  store: GameStore,
): Promise<Visit | undefined> {
  // One that only a newer version knows is the whole island here, and stays saved.
  const region = regionOf(await store.getExploring(userId, DAILY_PACK_ID));
  return region ? { region, finished: isFinished(missingIn(region, masks)) } : undefined;
}

/** Which masks a stored or called pack holds. Nothing is ever promised on the whole island. */
function pickFor(
  visit: Visit | undefined,
  odds: Odds[],
  powers: BuffTotals,
  masks: UserMask[],
  rand: () => number,
  search: Search,
): Found[] {
  if (visit) return pickLocalMasks(odds, powers, masks, rand, visit.region, search);
  return pickMasks(odds, powers, masks, rand, undefined, search).map((mask) => ({
    mask,
    promised: null,
  }));
}

/** The masks of a waiting look with what it promised, wherever the player is by now. */
async function keptLook(
  userId: string,
  packId: string,
  maskIds: string[],
  store: GameStore,
): Promise<Found[]> {
  const promised = await store.getPromisedColors(userId, packId);
  return maskIds.map((id, i) => ({
    mask: db.masks.find((m) => m.mask_id === id)!,
    promised: promised[i],
  }));
}

/** For the log only, as nothing else remembers where a pack was found. */
function foundIn(visit: Visit | undefined): { exploring?: string } {
  return visit ? { exploring: visit.region.key } : {};
}

/** What everyone looks for in a pack. The caller holds the lock, and read the rest after taking it. */
async function searchOf(
  userId: string,
  company: CompanyMember[],
  masks: UserMask[],
  store: GameStore,
): Promise<Search> {
  const lift = favoriteLift(company, masks);
  // Read even if nobody is looking: a full favorite passes its protodermis on all the same.
  const ids = await store.getFavoriteMasks(userId, DAILY_PACK_ID);
  return { favorites: readFavorites(ids), lift };
}

/** An ordinary pack, whose first mask is a certain Rare or better once that's due. */
function oddsOf(count: number, pity: number): Odds[] {
  const rareIsDue = pity >= PITY_THRESHOLD;
  return Array.from({ length: count }, (_, i): Odds =>
    rareIsDue && i === 0 ? "rare-or-better" : "normal",
  );
}

function pityAfter(results: DrawResultItem[], pity: number): number {
  return results.some((m) => m.rarity !== "COMMON") ? 0 : pity + 1;
}

/**
 * Calls time forward, which opens a pack at once while you wear Vahi. It never goes into
 * storage, so it can't be kept for another mask, or wait for a choice after a look.
 * Otherwise it's an ordinary pack.
 */
export async function openTimePackForUser(
  user: User,
  opts?: { seed?: string },
  store: GameStore = prismaStore,
): Promise<OpenResult> {
  await syncStory(user.id, store);
  const progress = await lockProgress(user.id, DAILY_PACK_ID, store);

  const masks = await store.getUserMasks(user.id);
  const company = await store.getCompany(user.id);
  const powers = companyPowers(company, masks);
  const calls = await timeCallsOf(user.id, powers, store);
  if (!calls) throw noTime("Only Vahi can call time forward.");
  if (calls.left < 1) throw noTime("You can't call time forward again yet.");

  const pack = db.packs.find((p) => p.pack_id === DAILY_PACK_ID)!;
  const rand = seededRandom(opts?.seed ?? `${user.id}-${Date.now()}-${GLOBAL_SEED_SALT}-time`);
  const odds = oddsOf(pack.masks_per_pack, progress.pity_counter);
  const search = await searchOf(user.id, company, masks, store);
  const visit = await visitOf(user.id, masks, store);
  const inside = pickFor(visit, odds, powers, masks, rand, search);
  await store.clearStrayPromises(user.id, DAILY_PACK_ID);
  const results = await openMasks(store, {
    userId: user.id,
    masks,
    powers,
    inside: inside.map(({ mask }) => mask),
    promised: inside.map(({ promised }) => promised),
    visit,
    rand,
    source: "time",
    hidden: hiddenColors(await store.getStoryEntries(user.id)),
    favorites: search.favorites,
  });

  const nextPity = pityAfter(results, progress.pity_counter);
  await store.upsertUserPackProgress({ ...progress, pity_counter: nextPity });
  await syncStory(user.id, store, results.map(asWorn));
  await advanceFerry(user.id, store);
  await advanceShop(user.id, store);
  await advanceMemories(user.id, store);

  // This one spends the use.
  await store.appendEvent({
    event_id: randomUUID(),
    user_id: user.id,
    type: TIME_CALL,
    payload: {},
    timestamp: new Date(),
  });
  await store.appendEvent({
    event_id: randomUUID(),
    user_id: user.id,
    type: "pack_open",
    payload: { pack_id: TIME_PACK_ID, ...foundIn(visit), results },
    timestamp: new Date(),
  });

  return { masks: results, pity_counter: nextPity };
}

async function timeCallsOf(
  userId: string,
  powers: BuffTotals,
  store: GameStore,
): Promise<TimeCalls | null> {
  // Most players don't have Vahi, so don't look for their calls.
  if (powers.time_calls < 1) return null;
  return timeCalls(powers, await store.getEventTimes(userId, TIME_CALL, heldSince()));
}

function noTime(message: string): Error {
  return Object.assign(new Error(message), { statusCode: 400, extra: { code: NO_TIME } });
}

/**
 * Opens the pack the crab brought for a moment of the story. It isn't one of the
 * player's stored packs, so the timer and the count toward a Rare stay as they are,
 * and an Akaku has nothing to look into: only a stored pack can wait for a choice.
 */
export async function openGiftForUser(
  user: User,
  key: string,
  opts?: { seed?: string },
  store: GameStore = prismaStore,
): Promise<OpenResult> {
  const packId = giftPackId(key);
  if (!packId) throw noGift();

  await syncStory(user.id, store, [], Boolean(user.clerk_id));
  const progress = await store.lockUserPackProgress(user.id, DAILY_PACK_ID);
  const friendsPack = friendPackId(key);
  const isYours = friendsPack
    ? await store.markFriendPackOpened(user.id, friendsPack, new Date())
    : await store.markGiftOpened(user.id, key, new Date());
  if (!isYours) throw noGift();

  const masks = await store.getUserMasks(user.id);
  const company = await store.getCompany(user.id);
  const powers = companyPowers(company, masks);
  const rand = seededRandom(opts?.seed ?? `${user.id}-${Date.now()}-${GLOBAL_SEED_SALT}-${key}`);
  // The certain one comes last, so the pack ends on it.
  const allies = allyFor(key);
  const odds: Odds[] = allies
    ? ["common", "rare"]
    : ["normal", giftOf(key) === "better" ? "rare-or-better" : "normal"];
  // A region's pack has its own promise to keep.
  const search = allies ? undefined : await searchOf(user.id, company, masks, store);
  const results = await openMasks(store, {
    userId: user.id,
    masks,
    powers,
    inside: pickMasks(odds, powers, masks, rand, allies, search),
    rand,
    source: "gift",
    allies,
    // A region's pack has fixed colors.
    hidden: allies ? undefined : hiddenColors(await store.getStoryEntries(user.id)),
    favorites: search?.favorites,
  });
  await syncStory(user.id, store, results.map(asWorn));
  // The only memory that comes with these, as they can hold the last of the twelve.
  await advanceShop(user.id, store);

  await store.appendEvent({
    event_id: randomUUID(),
    user_id: user.id,
    type: "pack_open",
    payload: { pack_id: packId, gift: key, results },
    timestamp: new Date(),
  });

  return { masks: results, pity_counter: progress?.pity_counter ?? 0 };
}

/** Which pack a gift's key is for, one a friend sent included, or null if it's for none. */
export function giftPackId(key: string): string | null {
  if (friendPackId(key)) return FRIEND_PACK_ID;
  const kind = giftOf(key);
  return kind && GIFT_PACK_IDS[kind];
}

function noGift(): Error {
  return Object.assign(new Error("No gift to open"), {
    statusCode: 400,
    extra: { code: NO_GIFT },
  });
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
  let buffs = opts?.buffs ?? (await powersOf(user.id, store));
  const progress = await store.getUserPackProgress(user.id, packId);
  let refreshed = progress && settleTimer(progress, buffs);

  // Persist progress if we realized time-based earnings or if we paused at cap.
  // This is required so users can't accrue a backlog while capped.
  if (
    !progress ||
    !refreshed ||
    refreshed.fractional_units !== progress.fractional_units ||
    refreshed.last_unit_ts.getTime() !== progress.last_unit_ts.getTime()
  ) {
    ({ progress: refreshed, buffs } = await saveSettled(user.id, packId, store));
  }
  const cap = packCap(buffs);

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
    time_calls: await timeCallsOf(user.id, buffs, store),
  };
}

/**
 * Saves everything the timer has earned, and gives the powers that counted. A save writes the
 * whole timer, so a copy read before the lock would undo a pack opened or a mask changed since.
 */
async function saveSettled(
  userId: string,
  packId: string,
  store: GameStore,
): Promise<{ progress: UserPackProgress; buffs: BuffTotals }> {
  return store.atomically(async (tx) => {
    const locked = await lockProgress(userId, packId, tx);
    const buffs = companyPowers(await tx.getCompany(userId), await tx.getUserMasks(userId));
    const progress = settleTimer(locked, buffs);
    await tx.upsertUserPackProgress(progress);
    return { progress, buffs };
  });
}

async function powersOf(userId: string, store: GameStore): Promise<BuffTotals> {
  const { company, masks } = await syncStory(userId, store);
  return companyPowers(company, masks);
}

/** The moments of the story, with the shrine or the memory that this visit brings, if any. */
async function entriesAtHome(
  userId: string,
  story: Story,
  store: GameStore,
): Promise<StoryEntry[]> {
  try {
    // Before a memory gets its turn, which then waits for this scene.
    if (await findShrine(userId, story.entries, store)) return await store.getStoryEntries(userId);
  } catch (err) {
    log.warn("[mePayload] couldn't look for the shrine", err);
  }
  // Most visits bring none, and then there's nothing more to read.
  if (!nextMemory(story, new Date(), RESTING_MS)) return story.entries;
  try {
    const saved = await advanceMemories(userId, store, RESTING_MS);
    return saved ? await store.getStoryEntries(userId) : story.entries;
  } catch (err) {
    // It can come another time, so a visit never fails over it.
    log.warn("[mePayload] couldn't bring a memory", err);
    return story.entries;
  }
}

export async function mePayload(
  kanohiId: boolean,
  userId: string,
  store: GameStore = prismaStore,
  opts?: { visitsHome?: boolean },
): Promise<MePayload> {
  const user = await store.getOrCreateUser(kanohiId, userId);
  if (!user) throw new Error("User not found");
  if (opts?.visitsHome) await advanceFerry(user.id, store, RESTING_MS);
  // Ensure user exists before upserting pack progress
  const story = await syncStory(user.id, store, [], Boolean(user.clerk_id));
  const { masks: userMasks, company } = story;
  const entries = opts?.visitsHome
    ? await entriesAtHome(user.id, story, store)
    : story.entries;
  const buffs = companyPowers(company, userMasks);
  const status = await packStatus(kanohiId, userId, DAILY_PACK_ID, store, { buffs });

  const friendPacks = await store.getFriendPacks(user.id);

  const knowsShop = entries.some(({ key, seen_at }) => key === LITTLE_SHOP && seen_at !== null);
  const favorites = knowsShop
    ? readFavorites(await store.getFavoriteMasks(user.id, DAILY_PACK_ID))
    : null;
  const knowsShrine = entries.some(({ key, seen_at }) => key === SHRINE && seen_at !== null);
  const savedSets = knowsShrine ? await store.getSavedSets(user.id) : null;

  const exploration = canExplore(entries)
    ? { region: regionOf(await store.getExploring(user.id, DAILY_PACK_ID))?.key ?? null }
    : null;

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
    eye_color: user.eye_color,
    company,
    scenes: pendingScenes(entries),
    soundAwarded: entries.some(({ key }) => key === SOUND),
    chronicle: writtenEntries(entries),
    appointed: appointment(entries),
    lessons: waitingLessons(entries),
    gifts: {
      waiting: waitingGifts(entries),
      opened: crabPacksOpened(entries),
    },
    friend_packs: {
      waiting: friendPacks.waiting.map(({ id, from }) => ({
        key: friendPackKey(id),
        kind: "pack",
        from,
      })),
      opened: friendPacks.opened,
    },
    favorites,
    exploration,
    saved_sets: savedSets,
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

  return store.atomically(async (tx) => {
    // The same lock as a pack open. Saving a mask writes its whole row, so a copy read
    // before the lock would undo what a pack added since. The row it locks always exists:
    // getOrCreateUser made it above, and has already saved it.
    await tx.lockUserPackProgress(user.id, DAILY_PACK_ID);
    const target = await tx.getUserMask(user.id, maskId);
    if (!target || target.owned_count <= 0) throw new Error("User does not own mask");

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
      await tx.upsertUserMask(target);
      await tx.appendEvent({
        event_id: randomUUID(),
        user_id: user.id,
        type: "color_change",
        payload: { mask_id: maskId, color: target.equipped_color },
        timestamp: new Date(),
      });
      return target;
    }

    // Verify the color is unlocked
    if (!yourColors(target).includes(color)) {
      throw new Error("Color not unlocked");
    }

    target.equipped_color = color;
    await tx.upsertUserMask(target);
    await tx.appendEvent({
      event_id: randomUUID(),
      user_id: user.id,
      type: "color_change",
      payload: { mask_id: maskId, color },
      timestamp: new Date(),
    });
    return target;
  });
}