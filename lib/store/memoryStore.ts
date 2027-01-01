import { randomUUID } from "crypto";
import { inCastOrder, isCharacter } from "../company/cast";
import { readSets } from "../company/sets";
import { PACK_UNITS_PER_PACK } from "../constants";
import { readPromises, savedPromises } from "../packs/promises";
import type {
  CompanyMember,
  EventRow,
  StoryEntry,
  User,
  UserMask,
  UserPackProgress,
  Worn,
} from "../types";
import type { GameStore } from "./gameStore";

/** The two columns of a waiting look. */
export interface WaitingLook {
  maskIds: string[];
  /** See lib/packs/promises.ts. */
  colors: string[];
}

export function createMemoryStore(opts?: {
  seedUserId?: string;
  seedPackId?: string;
  /** Oldest first. */
  seedFriendPacks?: { id: string; from: string; to: string }[];
  /** Kept as they are, so a test can change one as a version from before exploring does. */
  seedLooks?: { to: string; look: WaitingLook }[];
}): GameStore {
  const userId = opts?.seedUserId ?? "user-1";
  const packId = opts?.seedPackId ?? "free_daily_v1";

  let users: User[] = [
    {
      id: userId,
      username: "Test User",
      created_at: new Date(),
      last_active_at: new Date(),
      settings: {},
      eye_color: "default",
      created_from_guest: true,
      clerk_id: null,
    },
  ];

  let userMasks: UserMask[] = [
    {
      id: randomUUID(),
      user_id: userId,
      mask_id: "1",
      owned_count: 1,
      essence: 0,
      level: 1,
      equipped_slot: "TOA",
      unlocked_colors: ["red"],
      equipped_color: "red",
      last_acquired_at: new Date(),
    },
  ];

  let userPackProgress: UserPackProgress[] = [
    {
      user_id: userId,
      pack_id: packId,
      fractional_units: PACK_UNITS_PER_PACK,
      last_unit_ts: new Date(),
      pity_counter: 0,
      last_pack_claim_ts: null,
    },
  ];

  const events: EventRow[] = [];
  const looks = new Map<string, WaitingLook>(
    (opts?.seedLooks ?? []).map(({ to, look }) => [`${to} ${packId}`, look] as const),
  );
  const destinations = new Map<string, string | null>();
  const favorites = new Map<string, string[]>();
  const companies = new Map<string, CompanyMember[]>();
  // As text, like the database, so that nobody can change what's saved from outside.
  const savedSets = new Map<string, Map<number, string>>();
  const friendPacks = (opts?.seedFriendPacks ?? []).map((pack) => ({ ...pack, opened: false }));
  const stories = new Map<string, StoryEntry[]>();
  const copy = (member: CompanyMember): CompanyMember => ({
    ...member,
    worn: member.worn && { ...member.worn },
  });

  const store: GameStore = {
    async getOrCreateUser(kanohiId: boolean, userId: string) {
      const existing = users.find((u) => u.id === userId);
      if (existing) return existing;
      const created: User = {
        id: userId,
        username: userId,
        created_at: new Date(),
        last_active_at: new Date(),
        settings: {},
        eye_color: "default",
        created_from_guest: false,
        clerk_id: null,
      };
      users.push(created);
      userPackProgress.push({
        user_id: userId,
        pack_id: packId,
        fractional_units: PACK_UNITS_PER_PACK,
        last_unit_ts: new Date(),
        pity_counter: 0,
        last_pack_claim_ts: null,
      });
      return created;
    },

    async saveEyeColor(userId, color) {
      const user = users.find((u) => u.id === userId);
      if (!user) throw new Error("Unknown player");
      user.eye_color = color;
    },

    async getUserMask(uid, maskId) {
      return userMasks.find((m) => m.user_id === uid && m.mask_id === maskId);
    },

    async getUserMasks(uid) {
      return userMasks.filter((m) => m.user_id === uid);
    },

    async upsertUserMask(entry) {
      const idx = userMasks.findIndex(
        (m) => m.user_id === entry.user_id && m.mask_id === entry.mask_id,
      );
      if (idx >= 0) {
        userMasks[idx] = { ...entry, id: userMasks[idx].id };
      } else {
        userMasks.push(entry);
      }
    },

    async getUserPackProgress(uid, pid) {
      return userPackProgress.find(
        (p) => p.user_id === uid && p.pack_id === pid,
      );
    },

    async lockUserPackProgress(uid, pid) {
      // In-memory store is single-threaded in tests; no-op locking.
      return userPackProgress.find(
        (p) => p.user_id === uid && p.pack_id === pid,
      );
    },

    async upsertUserPackProgress(progress) {
      const idx = userPackProgress.findIndex(
        (p) => p.user_id === progress.user_id && p.pack_id === progress.pack_id,
      );
      if (idx >= 0) userPackProgress[idx] = progress;
      else userPackProgress.push(progress);
    },

    async getWaitingLook(uid, pid) {
      return [...(looks.get(`${uid} ${pid}`)?.maskIds ?? [])];
    },

    async saveWaitingLook(uid, pid, maskIds, promised) {
      const colors = promised ? savedPromises(maskIds, promised) : [];
      const look = looks.get(`${uid} ${pid}`);
      if (look) Object.assign(look, { maskIds: [...maskIds], colors });
      else looks.set(`${uid} ${pid}`, { maskIds: [...maskIds], colors });
    },

    async getPromisedColors(uid, pid) {
      const look = looks.get(`${uid} ${pid}`);
      return readPromises(look?.maskIds ?? [], look?.colors ?? []);
    },

    async clearStrayPromises(uid, pid) {
      const look = looks.get(`${uid} ${pid}`);
      if (look && look.maskIds.length === 0) look.colors = [];
    },

    async getExploring(uid, pid) {
      return destinations.get(`${uid} ${pid}`) ?? null;
    },

    async saveExploring(uid, pid, region) {
      destinations.set(`${uid} ${pid}`, region);
    },

    async getFavoriteMasks(uid, pid) {
      return [...(favorites.get(`${uid} ${pid}`) ?? [])];
    },

    async saveFavoriteMasks(uid, pid, maskIds) {
      favorites.set(`${uid} ${pid}`, [...maskIds]);
    },

    async getCompany(uid) {
      return (companies.get(uid) ?? []).filter((m) => isCharacter(m.character)).map(copy);
    },

    async getUnknownWorn(uid) {
      return (companies.get(uid) ?? []).reduce<Worn[]>(
        (list, { character, worn }) =>
          !isCharacter(character) && worn ? [...list, { ...worn }] : list,
        [],
      );
    },

    async saveCompanyMember(uid, member) {
      const others = (companies.get(uid) ?? []).filter((m) => m.character !== member.character);
      const { worn } = member;
      if (worn && others.some((m) => m.worn?.mask_id === worn.mask_id && m.worn.color === worn.color)) {
        throw new Error("Unique constraint failed on the fields: (`userId`,`maskId`,`color`)");
      }
      companies.set(uid, inCastOrder([...others, copy(member)]));
    },

    async getSavedSets(uid) {
      return readSets(
        Array.from(savedSets.get(uid) ?? []).map(([place, worn]) => ({
          place,
          worn: JSON.parse(worn),
        })),
      );
    },

    async saveSavedSet(uid, place, set) {
      const places = savedSets.get(uid) ?? new Map<number, string>();
      savedSets.set(uid, places.set(place, JSON.stringify(set)));
    },

    async getStoryEntries(uid) {
      return (stories.get(uid) ?? []).map((entry) => ({ ...entry }));
    },

    async addStoryEntries(uid, keys, reachedAt) {
      const saved = stories.get(uid) ?? [];
      const missing = Array.from(new Set(keys)).filter((key) => !saved.some((entry) => entry.key === key));
      stories.set(uid, [
        ...saved,
        ...missing.map((key) => ({
          key,
          reached_at: reachedAt,
          seen_at: null,
          gift_opened_at: null,
        })),
      ]);
      return missing.length;
    },

    async markStorySeen(uid, keys, at) {
      (stories.get(uid) ?? []).forEach((entry) => {
        if (keys.includes(entry.key)) entry.seen_at = entry.seen_at ?? at;
      });
    },

    async markGiftOpened(uid, key, at) {
      const entry = (stories.get(uid) ?? []).find((e) => e.key === key);
      if (!entry || entry.gift_opened_at) return false;
      entry.gift_opened_at = at;
      return true;
    },

    async getFriendPacks(uid) {
      const yours = friendPacks.filter(({ to }) => to === uid);
      return {
        waiting: yours.filter(({ opened }) => !opened).map(({ id, from }) => ({ id, from })),
        opened: yours.filter(({ opened }) => opened).length,
      };
    },

    async markFriendPackOpened(uid, id) {
      const pack = friendPacks.find((p) => p.id === id && p.to === uid && !p.opened);
      if (!pack) return false;
      pack.opened = true;
      return true;
    },

    async atomically(work) {
      return work(store);
    },

    async appendEvent(evt) {
      events.push(evt);
    },

    async getEventTimes(uid, type, since) {
      return events
        .filter((evt) => evt.user_id === uid && evt.type === type && evt.timestamp > since)
        .map((evt) => evt.timestamp);
    },

    async countEvents(uid, type) {
      return events.filter((evt) => evt.user_id === uid && evt.type === type).length;
    },
  };
  return store;
}
