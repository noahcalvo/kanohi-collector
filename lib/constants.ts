import type { BuffType, CompanionId, GiftKind, Rarity } from "./types";

export const RARITY_BASE_PROBS = {
  MYTHIC: 0.005,
  RARE: 0.05,
  COMMON: 0.945,
};

export const DISCOVERY_REROLL_CAP = 0.5;
export const DISCOVERY_ATTEMPTS_LIMIT = 3;
/** What a level adds to a favorite, as a part of its normal chance. By the mask worn. */
export const FAVORITE_STEP: Record<string, number> = { "2": 2 / 3, "11": 1 / 4 };
/** The most a favorite can be of its rarity. */
export const FAVORITE_SHARE_LIMIT = 0.8;
export const PACK_LUCK_CAP = 1; // Double both Rare and Mythic odds.
export const PACK_CD_CAP = 2; // +200% speed earns a pack in one third of the usual time.
export const COLOR_BUFF_CAP = 1.5; // 150%
/** While exploring, the chance of the region's color without Color variants. COLOR_BUFF_CAP makes it certain. */
export const LOCAL_COLOR_CHANCE = 0.5;
/** While exploring, the chance that a repeat becomes a mask the region still misses. */
export const LOCAL_SEARCH_CHANCE = 0.5;
// The most each power can add up to across the whole company.
export const POWER_LIMITS: Partial<Record<BuffType, number>> = {
  RARITY_ODDS: PACK_LUCK_CAP,
  CD_REDUCTION: PACK_CD_CAP,
  DISCOVERY: DISCOVERY_REROLL_CAP,
  COLOR_VARIANTS: COLOR_BUFF_CAP,
  PROTODERMIS: 3, // +300% awards four times the base amount.
  PACK_STACKING: 10,
  INSPECTION: 0.5,
  TIME: 3,
};
/** What each companion adds to their mask's power, at any level. */
export const COMPANION_POWER: Record<CompanionId, number> = {
  jaller: 0.01,
  maku: 0.0001,
  onepu: 0.0001,
};
export const PITY_THRESHOLD = 20;
export const GLOBAL_SEED_SALT = "kanohi-server-salt";

export const DUPLICATE_ESSENCE = 100;
/** The same for a finished village's two original masks, for a pack found there. */
export const LOCAL_PAIR_BASE = 200;
/** The most one of them gives, with the company's bonus. */
export const LOCAL_PAIR_LIMIT = 800;

/** The chance that a companion's mask comes in their color, each time it's drawn once it can. */
export const HIDDEN_COLOR_CHANCE: Record<CompanionId, number> = {
  onepu: 0.2,
  jaller: 0.2,
  maku: 0.015,
};
/** How long a memory rests after its scene, before the next one can come. */
export const MEMORY_REST_MS = 20 * 3_600_000;
/** How many of the crab's packs you open before you remember Naming day. */
export const CRAB_VISITS_BEFORE_NAMING = 8;

export const LEVEL_BASE_BY_RARITY: Record<Rarity, number> = {
  COMMON: 500,
  RARE: 300,
  MYTHIC: 400,
};

export const MAX_LEVEL_BY_RARITY = {
  COMMON: 10,
  RARE: 5,
  MYTHIC: 3,
};

const PACK_UNIT_SECONDS_DEFAULT = 21600 / 5; // 5 units per 6h -> 1 pack
const PACK_UNIT_SECONDS_ENV = process.env.PACK_UNIT_SECONDS ?? process.env.NEXT_PUBLIC_PACK_UNIT_SECONDS;
const parsedPackUnitSeconds = PACK_UNIT_SECONDS_ENV ? Number(PACK_UNIT_SECONDS_ENV) : PACK_UNIT_SECONDS_DEFAULT;
export const PACK_UNIT_SECONDS = Number.isFinite(parsedPackUnitSeconds) ? parsedPackUnitSeconds : PACK_UNIT_SECONDS_DEFAULT;
export const PACK_UNITS_PER_PACK = 5;
export const DAILY_PACK_ID = "free_daily_v1";
export const GIFT_PACK_IDS: Record<GiftKind, string> = {
  pack: "gift_pack_v1",
  better: "gift_better_pack_v1",
  region: "gift_region_pack_v1",
};
// The pack a friend sent, and how often: by one player to one friend, and to one player by everyone.
export const FRIEND_PACK_ID = "friend_pack_v1";
export const FRIEND_PACK_REST_HOURS = 72;
export const FRIEND_PACKS_PER_WEEK = 5;
export const FRIEND_LIMIT = 100;
// The pack Vahi calls forward, and how long each use takes to return.
export const TIME_PACK_ID = "time_pack_v1";
export const TIME_RETURNS_HOURS = 20;
// Error code of /api/packs/time when time can't be called forward now.
export const NO_TIME = "NO_TIME";
// Error code of /api/packs/open when no pack is ready and this request opened none.
export const PACK_NOT_READY = "PACK_NOT_READY";
// Its error code and words when the pack someone chose about isn't waiting anymore.
export const LOOK_GONE = "LOOK_GONE";
export const LOOK_GONE_LINE = "This pack was already opened.";
// Error codes of /api/me/exploring: before the sixth alliance, and while a look waits.
export const CANT_EXPLORE = "CANT_EXPLORE";
export const LOOK_WAITING = "LOOK_WAITING";
// Error code of /api/packs/gift when there is no such gift for this player, or not anymore.
export const NO_GIFT = "NO_GIFT";
// Pack stacking: maximum number of full packs a player can store without opening.
// Additional storage comes from PACK_STACKING buffs.
export const BASE_PACK_STORAGE_CAP = 3;
// Places in the shrine for what the whole company wears, and how many changes of masks lead there.
export const SAVED_SETS = 3;
export const SHRINE_AFTER = 30;
