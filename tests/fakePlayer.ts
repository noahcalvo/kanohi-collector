import { PACK_UNITS_PER_PACK } from "../lib/constants";
import type { GameStore } from "../lib/store/gameStore";
import { createMemoryStore, type WaitingLook } from "../lib/store/memoryStore";
import type { UserMask } from "../lib/types";

export const PLAYER = "player";
export const PACK = "free_daily_v1";

/** An owned mask, gray and level 1 unless told otherwise. */
export function owned(mask_id: string, more: Partial<UserMask> = {}): UserMask {
  return {
    id: `mask-${mask_id}`,
    user_id: PLAYER,
    mask_id,
    owned_count: 1,
    essence: 0,
    level: 1,
    equipped_slot: "NONE",
    unlocked_colors: ["standard"],
    equipped_color: "standard",
    last_acquired_at: new Date("2026-01-01T00:00:00.000Z"),
    ...more,
  };
}

/** A store with one player who has never visited since the company arrived. */
export async function playerWith(
  masks: UserMask[],
  packs = 1,
  friendPacks: { id: string; from: string }[] = [],
  look?: WaitingLook,
): Promise<GameStore> {
  // The memory store seeds a mask for its first player, so this one is another.
  const store = createMemoryStore({
    seedUserId: "someone-else",
    seedPackId: PACK,
    seedFriendPacks: friendPacks.map((pack) => ({ ...pack, to: PLAYER })),
    seedLooks: look && [{ to: PLAYER, look }],
  });
  await store.getOrCreateUser(true, PLAYER);
  for (const mask of masks) await store.upsertUserMask(mask);
  await setPacks(store, packs);
  return store;
}

export async function setPacks(store: GameStore, packs: number, since = new Date()) {
  const progress = (await store.getUserPackProgress(PLAYER, PACK))!;
  await store.upsertUserPackProgress({
    ...progress,
    fractional_units: packs * PACK_UNITS_PER_PACK,
    last_unit_ts: since,
  });
}

export async function storedPacks(store: GameStore): Promise<number> {
  const progress = (await store.getUserPackProgress(PLAYER, PACK))!;
  return progress.fractional_units / PACK_UNITS_PER_PACK;
}

/**
 * The same store with Postgres' locking: inside `atomically`, the lock is held
 * until that work ends, and anyone else asking for it waits.
 */
export function withLocks(base: GameStore): GameStore {
  let queue: Promise<void> = Promise.resolve();
  return {
    ...base,
    async atomically(work) {
      let release = () => {};
      let holds = false;
      const tx: GameStore = {
        ...base,
        async lockUserPackProgress(userId, packId) {
          if (!holds) {
            holds = true;
            const before = queue;
            queue = new Promise((resolve) => {
              release = resolve;
            });
            await before;
          }
          return base.lockUserPackProgress(userId, packId);
        },
        atomically: (inner) => inner(tx),
      };
      try {
        return await work(tx);
      } finally {
        release();
      }
    },
  };
}
