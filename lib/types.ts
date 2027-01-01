import type { EyeColor } from "./company/eyeColors";
import type { RegionKey } from "./exploration/regions";
import type { Favorites } from "./favorites";

export type Rarity = "COMMON" | "RARE" | "MYTHIC";
export type BuffType =
  | "RARITY_ODDS"
  | "CD_REDUCTION"
  | "PROTODERMIS"
  | "DISCOVERY"
  | "COLOR_VARIANTS"
  | "INSPECTION"
  | "TIME"
  | "PACK_STACKING"
  | "VISUAL";
export type EquipSlot = "NONE" | "TOA" | "TURAGA";

export interface Mask {
  mask_id: string;
  generation: number;
  name: string;
  base_rarity: Rarity;
  buff_type: BuffType;
  buff_base_value: number;
  max_level: number;
  description: string;
  original_color: string;
  is_unique_mythic?: boolean;
  transparent?: boolean;
  origin: string;
  maskOffsetY?: number;
  /** How much larger than its drawing it's worn, if the drawing is too small for a head. */
  maskScale?: number;
}

export interface User {
  id: string;
  username: string;
  created_at: Date;
  last_active_at: Date;
  eye_color: EyeColor;
  settings: Record<string, unknown>;
  created_from_guest: boolean;
  clerk_id: string | null;
}

export interface UserMask {
  id: string;
  user_id: string;
  mask_id: string;
  owned_count: number;
  essence: number;
  level: number;
  // From before the company. Only a player's first visit reads it.
  equipped_slot: EquipSlot;
  unlocked_colors: string[];
  equipped_color: string;
  last_acquired_at: Date;
}

/** The parts of an owned mask that the company's rules look at. */
export type OwnedMask = Pick<UserMask, "mask_id" | "level" | "owned_count" | "unlocked_colors">;

export type CompanionId = "jaller" | "maku" | "onepu";

export type CharacterId =
  | CompanionId
  | "you"
  | "tahu"
  | "gali"
  | "lewa"
  | "pohatu"
  | "kopaka"
  | "onua"
  | "vakama"
  | "nokama"
  | "matau"
  | "onewa"
  | "nuju"
  | "whenua";

export interface Character {
  id: CharacterId;
  name: string;
  kind: "you" | "toa" | "turaga" | "matoran";
  region: string | null;
  color: string | null;
  ownMaskId: string | null;
  // The glow is three channels, such as "255 42 24".
  eyes: { center: [string, string]; glow: string };
}

export interface Worn {
  mask_id: string;
  color: string;
}

export interface CompanyMember {
  character: CharacterId;
  // Null only for you, in your old mask.
  worn: Worn | null;
}

/** A moment of the story that a player has reached. */
export interface StoryEntry {
  key: string;
  // Null: reached before moments were saved.
  reached_at: Date | null;
  seen_at: Date | null;
  gift_opened_at: Date | null;
}

/** What the crab brings: in a better pack, one mask is Rare or Mythic for certain. */
export type GiftKind = "pack" | "better" | "region";

export interface Gift {
  // The moment it's for.
  key: string;
  kind: GiftKind;
  // Who sent it, if a friend did: the name they had then.
  from?: string;
}

/** A moment as the Chronicle shows it. */
export interface WrittenEntry {
  key: string;
  // An ISO date, or null: reached before moments were saved.
  reached_at: string | null;
}

/** Whether the ferry made the player the Chronicler, or Nokama's arrival did, before there was one. */
export type Appointment = "ferry" | "earlier";

/** Something the game explains once, see lib/story/lessons.ts. */
export type LessonId = "packs" | "powers" | "wearer" | "colors" | "leveling" | "trust";

/**
 * Something to show a player: who arrived, who now gives full power, what came of the ferry,
 * or what they remember.
 */
export interface Scene {
  kind: "gathering" | "arrival" | "ally" | "full-power" | "ferry" | "shrine" | "memory" | "sound";
  // The moments it covers, to be marked as seen.
  keys: string[];
  characters: CharacterId[];
}

export interface Pack {
  pack_id: string;
  name: string;
  masks_per_pack: number;
  guaranteed_min_rarity_floor: Rarity;
  featured_generation?: number;
  created_at: Date;
}

export interface UserPackProgress {
  user_id: string;
  pack_id: string;
  fractional_units: number;
  last_unit_ts: Date;
  pity_counter: number;
  last_pack_claim_ts?: Date | null;
}

/** Whether a player can send this friend a pack, and why not. */
export type SendState =
  | { kind: "hidden" }
  | { kind: "account" }
  | { kind: "ready" }
  // An ISO date.
  | { kind: "resting"; until: string }
  | { kind: "full" };

/** `old`: the mask you wake up in. `hidden`: one the viewer hasn't found. */
export type FriendWorn = { kind: "old" } | { kind: "hidden" } | ({ kind: "mask" } & Worn);

/** What one player may see of another, see lib/friends/card.ts. */
export interface FriendCard {
  // Of the friendship, never of the player.
  id: string;
  name: string;
  level: number;
  days: number;
  worn: FriendWorn;
  eye_color: EyeColor;
  joined: CharacterId[];
  masks_found: number;
  favorites: string[];
  send: SendState;
}

/** Whom a friend's code belongs to. */
export interface FriendInvite {
  code: string;
  name: string;
  // Whether the player has to choose a name of their own first.
  needs_name: boolean;
}

/** The Friends page. */
export interface FriendsPayload {
  // Null until they choose one, and the code comes with it.
  name: string | null;
  // With its dash.
  code: string | null;
  // Whether they have a mask, which adding a friend needs.
  can_add: boolean;
  // Newest first.
  friends: FriendCard[];
}

export interface EventRow {
  event_id: string;
  user_id?: string;
  type: string;
  payload: Record<string, unknown>;
  timestamp: Date;
}

export interface DrawResultItem {
  mask_id: string;
  name: string;
  offsetY?: number;
  rarity: Rarity;
  color: string;
  is_new: boolean;
  was_color_new: boolean;
  essence_awarded: number;
  essence_remaining: number;
  final_essence_remaining: number;
  level_before: number;
  level_after: number;
  final_level_after: number;
  unlocked_colors: string[];
  transparent?: boolean;
  /** Who got its protodermis, if it was a favorite at its highest level. */
  passed_to?: { mask_id: string; name: string };
}

export interface OpenResult {
  masks: DrawResultItem[];
  pity_counter: number;
}

/** What a player does with a pack they looked into. */
export type LookAction = "keep" | "swap";

/** A choice, and the masks it was made for, as a newer look may be waiting by now. */
export interface LookChoice {
  action: LookAction;
  mask_ids: string[];
}

/** What an X-ray tells about a mask. Never its color: that isn't drawn until the pack is opened. */
export interface LookMask {
  mask_id: string;
  name: string;
  rarity: Rarity;
  // Null: new to the player.
  level: number | null;
  colors_to_find: number;
  // Only while exploring: the region's color for its rarity, if they have the mask but not in
  // it. Null otherwise. It's about what was found, and never tells what the pack will bring.
  missing_color?: string | null;
  /** Regional color already owned, not the color promised by this pack. */
  found_color?: string;
}

export interface PackLook {
  // Whose Akaku it was. Null if nobody wears one anymore.
  by: CharacterId | null;
  masks: LookMask[];
}

/** The answer to opening a pack: what was in it, or a look inside before it's opened. */
export type PackAnswer = OpenResult | { look: PackLook };

export interface CollectionMask {
  mask_id: string;
  name: string;
  generation: number;
  rarity: Rarity;
  level: number;
  essence: number;
  owned_count: number;
  unlocked_colors: string[];
  equipped_color: string;
  transparent?: boolean;
  buff_type: BuffType;
  buff_base_value: number;
  description: string;
  origin: string;
  offsetY?: number;
}

// What the browser may see of a player. The player id is a guest's login
// secret, so it never leaves the server.
export type PublicUser = Pick<User, "created_at">;

export interface MePayload {
  user: PublicUser;
  eye_color: EyeColor;
  company: CompanyMember[];
  scenes: Scene[];
  soundAwarded: boolean;
  // Newest first.
  chronicle: WrittenEntry[];
  // Null until they're the Chronicler.
  appointed: Appointment | null;
  // The ones they haven't seen.
  lessons: LessonId[];
  // All waiting gifts, next one first. Only the crab's own packs count toward its visits.
  gifts: { waiting: Gift[]; opened: number };
  // Apart from the crab's own, oldest first. A page from before friends doesn't look here.
  friend_packs: { waiting: Gift[]; opened: number };
  // Null until the memory of the little shop has been seen.
  favorites: Favorites | null;
  // Null until all six alliances are reached. No region is the whole island.
  exploration: { region: RegionKey | null } | null;
  // What the shrine keeps in each of its places. Null until its scene has been seen.
  saved_sets: (CompanyMember[] | null)[] | null;
  // Always empty. Pages opened before the company arrived still read it.
  equipped: never[];
  total_buffs: BuffTotals;
  next_pack_ready_in_seconds: number;
  fractional_units: number;
  unlocked_colors: Record<string, string[]>;
  collection: CollectionMask[];
}

/** What's left of calling time forward, while you wear Vahi. */
export interface TimeCalls {
  left: number;
  // When the next use returns. Null while there's one left.
  next_in_seconds: number | null;
}

export interface StatusPayload {
  pack_ready: boolean;
  time_to_ready: number;
  // Time until the NEXT full pack is awarded (i.e., until stored_packs increments by 1).
  // Null when earning is paused (storage full).
  time_to_next_pack: number | null;
  fractional_units: number;
  pity_counter: number;
  stored_packs: number;
  pack_cap: number;
  earning_paused: boolean;
  // Null while you aren't wearing Vahi.
  time_calls: TimeCalls | null;
}

export interface BuffTotals {
  rarity_odds: number;
  cd_reduction: number;
  protodermis: number;
  discovery: number;
  inspection: number;
  color_variants: number;
  time_calls: number;
  pack_stacking: number;
}
