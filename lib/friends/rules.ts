import { FRIEND_PACKS_PER_WEEK, FRIEND_PACK_REST_HOURS } from "../constants";
import type { SendState } from "../types";

const HOUR_MS = 3_600_000;
const DAY_MS = 24 * HOUR_MS;
export const WEEK_MS = 7 * DAY_MS;

/** The levels of every mask someone owns, added up. */
export function totalLevel(masks: { owned_count: number; level: number }[]): number {
  return masks.reduce((sum, { owned_count, level }) => sum + (owned_count > 0 ? level : 0), 0);
}

/** Whole days since someone woke up on the beach. */
export function daysOnIsland(since: Date, now: Date): number {
  return Math.max(0, Math.floor((now.getTime() - since.getTime()) / DAY_MS));
}

/**
 * Whether a player can send a friend a pack. `lastSentAt` is their last one to this friend,
 * and `received` is what the friend got from anyone.
 */
export function sendState({
  hasAccount,
  seenNamingDay,
  lastSentAt,
  received,
  now,
}: {
  hasAccount: boolean;
  seenNamingDay: boolean;
  lastSentAt: Date | null;
  received: Date[];
  now: Date;
}): SendState {
  if (!seenNamingDay) return { kind: "hidden" };
  if (!hasAccount) return { kind: "account" };
  const until = lastSentAt && new Date(lastSentAt.getTime() + FRIEND_PACK_REST_HOURS * HOUR_MS);
  if (until && until > now) return { kind: "resting", until: until.toISOString() };
  const thisWeek = received.filter((at) => now.getTime() - at.getTime() < WEEK_MS);
  return thisWeek.length >= FRIEND_PACKS_PER_WEEK ? { kind: "full" } : { kind: "ready" };
}
