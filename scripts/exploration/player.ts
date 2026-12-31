/** A simulated player, from the starter pack on. Everything stays in memory. */
import { companyPowers, noBuffs } from "../../lib/buffs";
import { CAST, isCompanion } from "../../lib/company/cast";
import { favor, fullPowerAt, powerGiven, powerShare, wearable } from "../../lib/company/rules";
import {
  LEVEL_BASE_BY_RARITY,
  PACK_UNITS_PER_PACK,
  PACK_UNIT_SECONDS,
  PITY_THRESHOLD,
  POWER_LIMITS,
} from "../../lib/constants";
import { newUserMask, openMasks, pickMasks, seededRandom, type HiddenColor, type Odds } from "../../lib/draw";
import {
  FAVORITE_LIFT_LIMIT,
  LITTLE_SHOP,
  NO_FAVORITES,
  favoriteLift,
  liftOf,
  type Favorites,
} from "../../lib/favorites";
import { getAvailableColors } from "../../lib/maskColors";
import { packCap } from "../../lib/packTimer";
import { masks as maskDefs } from "../../lib/staticData";
import { waitingGifts } from "../../lib/story/chronicle";
import { giftOf, reachedEntries } from "../../lib/story/entries";
import { CROSSING, NOKAMA_JOINED, REQUEST } from "../../lib/story/ferry";
import { WORE_PAKARI, hasBothSets, hiddenColors } from "../../lib/story/memories";
import { nextMemory } from "../../lib/story/memoryTurns";
import { ACCOUNT, ALLIES, SOUND, allyFor, milestones, type Allies } from "../../lib/story/milestones";
import { timeCalls } from "../../lib/timeCalls";
import type {
  BuffTotals,
  BuffType,
  CharacterId,
  CompanyMember,
  DrawResultItem,
  Mask,
  StoryEntry,
  UserMask,
} from "../../lib/types";
import {
  isFinished,
  maskStore,
  missingIn,
  openExploring,
  pickExploring,
  type Ceiling,
  type Promotion,
  type Slot,
} from "./rules";

export type Mode = "current" | { promotion: Promotion; ceiling: Ceiling };

export interface Options {
  /** "strong" dresses everyone for the most power, once a day. "none" gives no power at all. */
  company: "none" | "strong";
  gifts: boolean;
  vahi: boolean;
  xray: boolean;
  /** "fixed" keeps two random ones. "changing" always marks what's still missing. */
  favorites: "none" | "fixed" | "changing";
  /** Which unfinished region comes next. "hop" picks another at every visit. */
  region: "nearest" | "random" | "hop";
  /**
   * Whether finished villages are visited while their two masks can still gain a level:
   * once all six are finished, or by staying in each before going on.
   */
  returns: "never" | "after" | "stays";
  /** The hours of the day they open packs at. */
  visits: readonly number[];
}

export const OFTEN = [8, 12, 17, 22] as const;
export const DEFAULTS: Options = {
  company: "strong",
  gifts: true,
  vahi: true,
  xray: false,
  favorites: "fixed",
  region: "nearest",
  returns: "never",
  visits: OFTEN,
};

export interface Mark {
  packs: number;
  day: number;
}

/** What a finished village's pair could still gain when it was finished. */
export interface PairAtFinish {
  protodermisLeft: number;
  bonus: number;
}

export interface Player {
  id: string;
  options: Options;
  masks: Map<string, UserMask>;
  entries: StoryEntry[];
  company: CompanyMember[];
  powers: BuffTotals;
  lift: number;
  hidden: HiddenColor[];
  favorites: Favorites;
  region: Allies | null;
  pity: number;
  units: number;
  now: number;
  visits: number;
  dressedOn: number;
  dressedFor: string;
  calls: number[];
  /** Stored packs and those Vahi called forward. The crab's are apart. */
  packs: number;
  gifts: number;
  /** How many moments there were when the crab was last asked. */
  askedAt: number;
  rares: number;
  marks: Record<string, Mark>;
  pairs: PairAtFinish[];
}

const DAY = 24 * 3_600_000;
const HOUR = 3_600_000;
const START = Date.UTC(2026, 0, 1);
const VAHI = "13";
const PAKARI = "6";
const toa = CAST.filter((c) => c.kind === "toa");
const turaga = CAST.filter((c) => c.kind === "turaga");
const commons = maskDefs.filter((def) => def.base_rarity === "COMMON");
const rares = maskDefs.filter((def) => def.base_rarity === "RARE");
const collectable = [...commons, ...rares];
const COMPANION_MEMORIES = ["memory:wrong-size", "memory:first-morning", "memory:footprints"];

export const dayOf = (player: Player) => Math.floor((player.now - START) / DAY);
const allMasks = (player: Player) => Array.from(player.masks.values());
const has = (player: Player, key: string) => player.entries.some((entry) => entry.key === key);
const pickOne = <T>(items: readonly T[], seed: string) => items[Math.floor(seededRandom(seed)() * items.length)];

/** A new player with a Great Mask in its own color, or one with these masks and no story yet. */
export function newPlayer(id: string, options: Options, masks?: UserMask[]): Player {
  const player: Player = {
    id,
    options,
    masks: new Map((masks ?? []).map((mask) => [mask.mask_id, mask])),
    entries: [],
    company: [{ character: "you", worn: null }],
    powers: noBuffs(),
    lift: 0,
    hidden: [],
    favorites: NO_FAVORITES,
    region: null,
    pity: 0,
    units: PACK_UNITS_PER_PACK,
    now: START + options.visits[0] * HOUR,
    visits: 0,
    dressedOn: -1,
    dressedFor: "",
    calls: [],
    packs: 0,
    gifts: 0,
    askedAt: 0,
    rares: 0,
    marks: {},
    pairs: [],
  };
  if (!masks) {
    const own = pickOne(rares, `${id}:starter`);
    player.masks.set(own.mask_id, {
      ...newUserMask(id, own.mask_id),
      owned_count: 1,
      unlocked_colors: [own.original_color],
      equipped_color: own.original_color,
    });
  }
  return player;
}

export function copyPlayer(player: Player): Player {
  return structuredClone(player);
}

async function openStarter(player: Player) {
  const rand = seededRandom(`${player.id}:tutorial`);
  const masks = allMasks(player);
  await openMasks(maskStore(player.masks), {
    userId: player.id,
    masks,
    powers: noBuffs(),
    inside: pickMasks(["common", "common"], noBuffs(), masks, rand),
    rand,
  });
  if (player.options.gifts) save(player, [SOUND, ACCOUNT]);
  tellStory(player);
}

/** Plays visit after visit until `done`, which is asked after each one. */
export async function playUntil(player: Player, mode: Mode, done: (player: Player) => boolean) {
  if (player.entries.length === 0) await openStarter(player);
  while (!done(player)) await visit(player, mode);
}

async function visit(player: Player, mode: Mode) {
  const { visits } = player.options;
  const day = Math.floor(player.visits / visits.length);
  const now = START + day * DAY + visits[player.visits % visits.length] * HOUR;
  earn(player, now - player.now);
  player.now = now;
  player.visits += 1;
  dress(player);
  if (player.options.region === "hop") player.region = null;

  while (player.units >= PACK_UNITS_PER_PACK) {
    prepare(player, mode);
    await openStoredPack(player, mode, `${player.id}:pack:${player.packs}`);
    await afterPack(player);
  }
  while ((timeCalls(player.powers, player.calls.map((at) => new Date(at)), new Date(now))?.left ?? 0) > 0) {
    player.calls = [...player.calls.slice(-5), now];
    prepare(player, mode);
    await openOrdinary(player, mode, seededRandom(`${player.id}:pack:${player.packs}`));
    await afterPack(player);
  }
}

function earn(player: Player, ms: number) {
  const speed = 1 + player.powers.cd_reduction;
  const cap = packCap(player.powers) * PACK_UNITS_PER_PACK;
  const earned = player.units + ((ms / 1000) * speed) / PACK_UNIT_SECONDS;
  player.units = Math.max(player.units, Math.min(cap, earned));
}

// --- packs ---

/** A pack from storage, which an Akaku may see into. The seeds work as in lib/engine.ts. */
export async function openStoredPack(player: Player, mode: Mode, seed: string): Promise<DrawResultItem[]> {
  player.units -= PACK_UNITS_PER_PACK;
  const rand = seededRandom(seed);
  if (!player.options.xray || rand() >= player.powers.inspection) return openOrdinary(player, mode, rand);
  const seen = pick(player, mode, rand);
  // The choice is another request, with a seed of its own.
  const next = seededRandom(`${seed}:choice`);
  return open(player, mode, isWanted(player, mode, seen) ? seen : pick(player, mode, next), next);
}

function openOrdinary(player: Player, mode: Mode, rand: () => number) {
  return open(player, mode, pick(player, mode, rand), rand);
}

const regionFor = (player: Player, mode: Mode) => (mode === "current" ? null : player.region);

function pick(player: Player, mode: Mode, rand: () => number): Slot[] {
  const odds: Odds[] = [player.pity >= PITY_THRESHOLD ? "rare-or-better" : "normal", "normal"];
  const search = { favorites: player.favorites, lift: player.lift };
  const masks = allMasks(player);
  const region = regionFor(player, mode);
  if (region && mode !== "current") {
    return pickExploring(odds, player.powers, masks, rand, region, search, mode.promotion);
  }
  return pickMasks(odds, player.powers, masks, rand, undefined, search).map((mask) => ({
    mask,
    guaranteed: false,
  }));
}

async function open(player: Player, mode: Mode, slots: Slot[], rand: () => number) {
  const { id: userId, powers, hidden, favorites } = player;
  const store = maskStore(player.masks);
  const region = regionFor(player, mode);
  const results =
    region && mode !== "current"
      ? await openExploring(store, { userId, powers, slots, rand, region, ceiling: mode.ceiling, hidden, favorites })
      : await openMasks(store, {
          userId,
          masks: allMasks(player),
          powers,
          inside: slots.map(({ mask }) => mask),
          rand,
          hidden,
          favorites,
        });
  player.pity = results.some(({ rarity }) => rarity !== "COMMON") ? 0 : player.pity + 1;
  player.packs += 1;
  player.rares += results.filter(({ rarity }) => rarity === "RARE").length;
  return results;
}

/** Whether a pack seen by X-ray holds Vahi or anything still to find where the player is. */
function isWanted(player: Player, mode: Mode, slots: Slot[]): boolean {
  const region = regionFor(player, mode);
  return slots.some(({ mask, guaranteed }) => {
    if (guaranteed || mask.base_rarity === "MYTHIC") return true;
    return region
      ? missingIn(region, mask.base_rarity, allMasks(player)).includes(mask)
      : colorsLeft(player, mask) > 0;
  });
}

const colorsLeft = (player: Player, def: Mask) => {
  const found = player.masks.get(def.mask_id)?.unlocked_colors ?? [];
  return getAvailableColors(def.base_rarity, def.generation, def.original_color).filter(
    (color) => color !== "standard" && !found.includes(color),
  ).length;
};

async function openGifts(player: Player) {
  if (!player.options.gifts || player.askedAt === player.entries.length) return;
  for (let gift = waitingGifts(player.entries)[0]; gift; gift = waitingGifts(player.entries)[0]) {
    const { key } = gift;
    player.entries.find((entry) => entry.key === key)!.gift_opened_at = new Date(player.now);
    const allies = allyFor(key);
    const odds: Odds[] = allies
      ? ["common", "rare"]
      : ["normal", giftOf(key) === "better" ? "rare-or-better" : "normal"];
    const rand = seededRandom(`${player.id}:gift:${key}`);
    const masks = allMasks(player);
    const search = allies ? undefined : { favorites: player.favorites, lift: player.lift };
    await openMasks(maskStore(player.masks), {
      userId: player.id,
      masks,
      powers: player.powers,
      inside: pickMasks(odds, player.powers, masks, rand, allies, search),
      rand,
      allies,
      hidden: allies ? undefined : player.hidden,
      favorites: search?.favorites,
    });
    player.gifts += 1;
    tellStory(player);
  }
  player.askedAt = player.entries.length;
}

// --- the story ---

function save(player: Player, keys: string[]) {
  const at = new Date(player.now);
  const added = keys.filter((key) => !has(player, key));
  // Every scene is watched at once.
  player.entries.push(...added.map((key) => ({ key, reached_at: at, seen_at: at, gift_opened_at: null })));
  return added.length > 0;
}

/** What a change of masks can bring. Levels and colors are all that count. */
function signature(player: Player): string {
  return allMasks(player)
    .map(({ mask_id, level, unlocked_colors }) => `${mask_id}.${level}.${unlocked_colors.length}`)
    .join();
}

let lastSeen: { player: Player; signature: string } | null = null;

function tellStory(player: Player) {
  const current = signature(player);
  if (lastSeen?.player === player && lastSeen.signature === current) return;
  lastSeen = { player, signature: current };

  const masks = allMasks(player);
  const reached = reachedEntries(masks);
  save(player, [...reached, ...milestones(masks, reached, player.options.gifts)]);
  // They try a Pakari on as soon as they have one, which is what the first memory waits for.
  if (player.masks.has(PAKARI)) save(player, [WORE_PAKARI]);
  player.hidden = hiddenColors(player.entries);
  arrive(player);
  feel(player);
  mark(player);
}

async function afterPack(player: Player) {
  if (has(player, REQUEST)) save(player, [CROSSING]);
  else if (has(player, NOKAMA_JOINED)) save(player, [REQUEST]);
  tellStory(player);
  if (!has(player, LITTLE_SHOP) && hasBothSets(player.entries)) save(player, [LITTLE_SHOP]);
  else if (!COMPANION_MEMORIES.every((key) => has(player, key))) {
    const { company, entries } = player;
    const memory = nextMemory({ masks: allMasks(player), company, entries }, new Date(player.now));
    if (memory) save(player, [memory]);
  }
  player.hidden = hiddenColors(player.entries);
  await openGifts(player);
}

/** Notes when things first happened. */
function mark(player: Player) {
  const masks = allMasks(player);
  const note = (key: string, isTrue: boolean) => {
    if (isTrue && !player.marks[key]) player.marks[key] = { packs: player.packs, day: dayOf(player) };
  };
  const count = (key: string, amount: number) => {
    for (let i = 1; i <= amount; i += 1) note(`${key}:${i}`, true);
  };
  const isFull = ({ id }: { id: CharacterId }) => favor(id, masks) >= fullPowerAt(id)!;
  const finished = ALLIES.filter((pair) => isFinished(pair, masks));
  for (const pair of finished) {
    if (player.marks[`village:${pair.region}`]) continue;
    note(`village:${pair.region}`, true);
    player.pairs.push({ protodermisLeft: pairLeft(player, pair), bonus: player.powers.protodermis });
  }
  count("villages", finished.length);
  note("allies", ALLIES.every(({ key }) => has(player, key)));
  count("full-toa", toa.filter(isFull).length);
  note("full-all", [...toa, ...turaga].every(isFull));
  count("golden", toa.filter(({ id }) => favor(id, masks) >= 6).length);
  for (const id of ["jaller", "maku", "onepu"]) note(id, has(player, `joined:${id}`));
  note("levels", collectable.every((def) => player.masks.get(def.mask_id)?.level === def.max_level));
}

/** Protodermis until a mask is at its highest level. */
function levelLeft(player: Player, maskId: string): number {
  const def = maskDefs.find((m) => m.mask_id === maskId)!;
  const own = player.masks.get(maskId);
  const { level, essence } = own ?? { level: 1, essence: 0 };
  let left = -essence;
  for (let at = level; at < def.max_level; at += 1) left += LEVEL_BASE_BY_RARITY[def.base_rarity] * at;
  return level >= def.max_level ? 0 : left;
}

const pairLeft = (player: Player, pair: Allies) =>
  levelLeft(player, pair.toa.ownMaskId!) + levelLeft(player, pair.turaga.ownMaskId!);

export const levelsOf = (player: Player, rarity: "COMMON" | "RARE") =>
  (rarity === "COMMON" ? commons : rares).reduce(
    (sum, def) => sum + (player.masks.get(def.mask_id)?.level ?? 0),
    0,
  );

export const finishedVillages = (player: Player) =>
  ALLIES.filter((pair) => isFinished(pair, allMasks(player))).length;

export const commonSides = (player: Player) =>
  turaga.filter(({ id }) => favor(id, allMasks(player)) === 6).length;

export const raresFound = (player: Player) =>
  toa.reduce((sum, { id }) => sum + favor(id, allMasks(player)), 0);

// --- choices ---

function prepare(player: Player, mode: Mode) {
  if (mode !== "current" && player.marks.allies) player.region = nextRegion(player);
  chooseFavorites(player);
}

function nextRegion(player: Player): Allies | null {
  const masks = allMasks(player);
  const { returns } = player.options;
  if (player.region && !isFinished(player.region, masks)) return player.region;
  if (returns === "stays" && player.region && pairLeft(player, player.region) > 0) return player.region;
  const open = ALLIES.filter((pair) => !isFinished(pair, masks));
  if (open.length === 0) {
    if (returns === "never") return null;
    if (player.region && pairLeft(player, player.region) > 0) return player.region;
    const useful = ALLIES.filter((pair) => pairLeft(player, pair) > 0);
    return useful.sort((a, b) => pairLeft(player, b) - pairLeft(player, a))[0] ?? null;
  }
  if (player.options.region !== "nearest") return pickOne(open, `${player.id}:region:${player.packs}`);
  // The fewest Rares to go, then the fewest Commons.
  const toGo = (pair: Allies) => missingIn(pair, "RARE", masks).length * 10 + missingIn(pair, "COMMON", masks).length;
  return open.sort((a, b) => toGo(a) - toGo(b))[0];
}

function chooseFavorites(player: Player) {
  const { favorites } = player.options;
  if (favorites === "none" || !has(player, LITTLE_SHOP)) return;
  if (favorites === "fixed") {
    if (player.favorites !== NO_FAVORITES) return;
    player.favorites = {
      common: pickOne(commons, `${player.id}:favorite-common`).mask_id,
      rare: pickOne(rares, `${player.id}:favorite-rare`).mask_id,
    };
    return;
  }
  player.favorites = { common: mostUseful(player, commons), rare: mostUseful(player, rares) };
}

/** What a player who changes favorites marks: one the region misses, or with the most colors left. */
function mostUseful(player: Player, defs: Mask[]): string {
  const { region } = player;
  const rarity = defs[0].base_rarity === "RARE" ? "RARE" : "COMMON";
  const missing = region ? missingIn(region, rarity, allMasks(player)) : [];
  if (missing.length > 0) return missing[0].mask_id;
  const need = (def: Mask) => colorsLeft(player, def) * 1e6 + levelLeft(player, def.mask_id);
  return [...defs].sort((a, b) => need(b) - need(a))[0].mask_id;
}

// --- the company ---

const WEIGHTS: Partial<Record<BuffType, number>> = {
  CD_REDUCTION: 1,
  RARITY_ODDS: 1,
  COLOR_VARIANTS: 1,
  PROTODERMIS: 0.8,
};

function arrive(player: Player) {
  const masks = allMasks(player);
  const joining = CAST.filter(
    ({ id }) => favor(id, masks) > 0 && !player.company.some(({ character }) => character === id),
  );
  player.company.push(...joining.map(({ id }) => ({ character: id, worn: wearable(id, masks)[0] })));
}

/** Once a day, everyone takes whatever adds the most, up to each power's limit. */
function dress(player: Player) {
  if (player.dressedOn === dayOf(player)) return;
  player.dressedOn = dayOf(player);
  const look = `${signature(player)}|${player.company.length}|${has(player, LITTLE_SHOP)}`;
  if (player.dressedFor === look) return;
  player.dressedFor = look;

  const { options } = player;
  const masks = allMasks(player);
  const you = player.company.find(({ character }) => character === "you")!;
  const wearsVahi = options.vahi && player.masks.has(VAHI);
  you.worn = wearsVahi ? { mask_id: VAHI, color: "gold" } : null;
  if (options.company === "strong") {
    const knowsAll = collectable.every((def) => player.masks.has(def.mask_id));
    const searches = options.favorites !== "none" && has(player, LITTLE_SHOP);
    const offers = player.company
      .filter(({ character }) => !isCompanion(character) && !(character === "you" && wearsVahi))
      .map((member) => ({
        member,
        masks: (member.character === "you"
          ? masks.filter(({ mask_id }) => mask_id !== VAHI).map(({ mask_id }) => ({ mask_id, color: "standard" }))
          : wearable(member.character, masks)
        ).map((worn) => ({
          worn,
          gives: gives(player, member.character, worn.mask_id, masks, knowsAll, searches),
        })),
      }));
    const totals: Record<string, number> = {};
    const gain = ({ power, part, weight }: Gift) => weight * (Math.min(1, (totals[power] ?? 0) + part) - (totals[power] ?? 0));
    while (offers.length > 0) {
      let best = { offer: 0, choice: 0, value: -1 };
      offers.forEach((offer, i) =>
        offer.masks.forEach((choice, j) => {
          const value = choice.gives ? gain(choice.gives) : 0;
          if (value > best.value) best = { offer: i, choice: j, value };
        }),
      );
      const [{ member, masks: choices }] = offers.splice(best.offer, 1);
      const chosen = choices[best.choice];
      if (!chosen) continue;
      member.worn = chosen.worn;
      if (chosen.gives) {
        const { power, part } = chosen.gives;
        totals[power] = Math.min(1, (totals[power] ?? 0) + part);
      }
    }
  }
  feel(player);
}

interface Gift {
  power: string;
  /** Of the power's limit. */
  part: number;
  weight: number;
}

function gives(
  player: Player,
  id: CharacterId,
  maskId: string,
  masks: UserMask[],
  knowsAll: boolean,
  searches: boolean,
): Gift | null {
  const def = maskDefs.find((m) => m.mask_id === maskId)!;
  const own = player.masks.get(maskId)!;
  if (def.buff_type === "DISCOVERY" && searches) {
    const lift = liftOf(maskId, own.level, powerShare(id, maskId, masks));
    return { power: "favorites", part: lift / FAVORITE_LIFT_LIMIT, weight: 0.6 };
  }
  const weight =
    WEIGHTS[def.buff_type] ??
    (def.buff_type === "DISCOVERY" && !knowsAll ? 0.6 : def.buff_type === "INSPECTION" && player.options.xray ? 0.6 : 0);
  return weight === 0
    ? null
    : { power: def.buff_type, part: powerGiven(id, own, masks) / POWER_LIMITS[def.buff_type]!, weight };
}

/** The powers as they are now: a level or a new color counts at once. */
function feel(player: Player) {
  const masks = allMasks(player);
  const powers = companyPowers(player.company, masks);
  const isStrong = player.options.company === "strong";
  player.powers = isStrong ? powers : { ...noBuffs(), time_calls: powers.time_calls };
  player.lift = isStrong ? favoriteLift(player.company, masks) : 0;
}
