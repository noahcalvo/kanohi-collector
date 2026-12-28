import {
  BASE_PACK_STORAGE_CAP,
  PACK_UNITS_PER_PACK,
  PACK_UNIT_SECONDS,
} from "./constants";
import type { BuffTotals } from "./types";

export type Timer = { fractional_units: number; last_unit_ts: Date };

/** How many packs fit in storage. Only whole packs of extra room count. */
export function packCap(powers: BuffTotals): number {
  return Math.max(BASE_PACK_STORAGE_CAP + Math.floor(powers.pack_stacking), 0);
}

/**
 * A copy of the timer with everything earned up to now. Earning stops at the
 * storage limit, but packs already over it stay until they're opened.
 */
export function settleTimer<T extends Timer>(timer: T, powers: BuffTotals): T {
  const capUnits = packCap(powers) * PACK_UNITS_PER_PACK;
  if (timer.fractional_units >= capUnits || PACK_UNIT_SECONDS <= 0) {
    // While storage is full the clock keeps restarting, so no time is saved up.
    return {
      ...timer,
      fractional_units: Math.max(timer.fractional_units, capUnits),
      last_unit_ts: new Date(),
    };
  }

  const now = Math.floor(Date.now() / 1000);
  const last = Math.floor(timer.last_unit_ts.getTime() / 1000);
  const speed = 1 + powers.cd_reduction;
  const gained = Math.floor((Math.max(now - last, 0) * speed) / PACK_UNIT_SECONDS);
  if (gained <= 0) return { ...timer };
  if (timer.fractional_units + gained >= capUnits) {
    return { ...timer, fractional_units: capUnits, last_unit_ts: new Date() };
  }
  // The clock moves to when the last unit was earned, which keeps the time left over.
  const earnedAt = last + Math.floor((gained * PACK_UNIT_SECONDS) / speed);
  return {
    ...timer,
    fractional_units: timer.fractional_units + gained,
    last_unit_ts: new Date(earnedAt * 1000),
  };
}

/** What a change of storage costs: only packs that lose the room they were in. */
export function packsLost(stored: number, cap: number, nextCap: number): number {
  return Math.max(0, Math.min(stored, cap) - nextCap);
}

/** The timer's units after a change of storage, by the same rule as packsLost. */
export function unitsAfterSwap(units: number, cap: number, nextCap: number): number {
  return units - packsLost(units, cap, nextCap);
}
