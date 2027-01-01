import type { EyeColor } from "../company/eyeColors";
import type {
  CompanyMember,
  EventRow,
  StoryEntry,
  User,
  UserMask,
  UserPackProgress,
  Worn,
} from "../types";

export type GameStore = {
  getOrCreateUser: (kanohiId: boolean, userId: string) => Promise<User>;

  saveEyeColor: (userId: string, color: EyeColor) => Promise<void>;

  getUserMask: (
    userId: string,
    maskId: string,
  ) => Promise<UserMask | undefined>;
  getUserMasks: (userId: string) => Promise<UserMask[]>;
  upsertUserMask: (entry: UserMask) => Promise<void>;

  getUserPackProgress: (
    userId: string,
    packId: string,
  ) => Promise<UserPackProgress | undefined>;

  /**
   * If supported by the backing store, lock the progress row for update.
   * Used to serialize concurrent pack opens for the same user.
   */
  lockUserPackProgress: (
    userId: string,
    packId: string,
  ) => Promise<UserPackProgress | undefined>;
  upsertUserPackProgress: (progress: UserPackProgress) => Promise<void>;

  /** The masks of a pack that was looked into but not opened yet, or none. Read it under the lock. */
  getWaitingLook: (userId: string, packId: string) => Promise<string[]>;
  /**
   * Only a look or an open may call this. No masks: nothing is waiting. It isn't part of
   * UserPackProgress, so saving the timer can't undo a look. Colors promised to an earlier
   * look are always replaced, by none if there are none here.
   */
  saveWaitingLook: (
    userId: string,
    packId: string,
    maskIds: string[],
    promised?: (string | null)[],
  ) => Promise<void>;
  /** The colors promised to the waiting look, one for each of its masks. Never sent to a page. */
  getPromisedColors: (userId: string, packId: string) => Promise<(string | null)[]>;
  /**
   * Clears promises that no look is waiting for. A version from before exploring leaves them
   * when it opens a pack that was looked into, and a later look at the same two masks would get
   * them. Writes nothing if there are none, and never touches a look that waits.
   */
  clearStrayPromises: (userId: string, packId: string) => Promise<void>;

  /**
   * The key of the region a player explores, or null for the whole island. Read it under the
   * lock. It's as it was saved, even if this version doesn't know it.
   */
  getExploring: (userId: string, packId: string) => Promise<string | null>;
  /** Not part of UserPackProgress, so saving the timer can't undo it. */
  saveExploring: (userId: string, packId: string, region: string | null) => Promise<void>;

  /** The masks marked as favorites, or none. Read it under the lock. */
  getFavoriteMasks: (userId: string, packId: string) => Promise<string[]>;
  /** Not part of UserPackProgress, so saving the timer can't undo it. */
  saveFavoriteMasks: (userId: string, packId: string, maskIds: string[]) => Promise<void>;

  /** Everyone who has joined, in cast order. */
  getCompany: (userId: string) => Promise<CompanyMember[]>;
  /** What characters from a newer version wear. Their rows stay as they are. */
  getUnknownWorn: (userId: string) => Promise<Worn[]>;
  /** Fails if someone else already wears that mask in that color. */
  saveCompanyMember: (userId: string, member: CompanyMember) => Promise<void>;

  /** One for each place, null where nothing readable is saved. */
  getSavedSets: (userId: string) => Promise<(CompanyMember[] | null)[]>;
  /** Replaces what was saved in that place. */
  saveSavedSet: (userId: string, place: number, set: CompanyMember[]) => Promise<void>;

  getStoryEntries: (userId: string) => Promise<StoryEntry[]>;
  /** Skips saved moments and returns the number of new ones. */
  addStoryEntries: (userId: string, keys: string[], reachedAt: Date | null) => Promise<number>;
  /** Skips moments that were already seen. */
  markStorySeen: (userId: string, keys: string[], at: Date) => Promise<void>;
  /** False if the player never reached that moment, or its gift is already open. */
  markGiftOpened: (userId: string, key: string, at: Date) => Promise<boolean>;

  /** The packs friends sent this player: those still waiting, oldest first, and how many were opened. */
  getFriendPacks: (
    userId: string,
  ) => Promise<{ waiting: { id: string; from: string }[]; opened: number }>;
  /** False if nobody sent this player that pack, or it's already open. */
  markFriendPackOpened: (userId: string, id: string, at: Date) => Promise<boolean>;

  /** Runs the work in one transaction, or in the one this store is already part of. */
  atomically: <T>(work: (store: GameStore) => Promise<T>) => Promise<T>;

  appendEvent: (evt: EventRow) => Promise<void>;
  /** When events of this type were saved, after `since`. Calling time forward counts on them. */
  getEventTimes: (userId: string, type: string, since: Date) => Promise<Date[]>;
  countEvents: (userId: string, type: string) => Promise<number>;
};
