import type { Gift } from "../../lib/types";

/**
 * The crab's packs, next one first. `shown` are the ones opened here, which the page's
 * data may still list. One whose answer was `lost` comes back first, even if the server
 * already counts it as opened: asking again gives the same masks.
 */
export function crabPacks(waiting: Gift[], shown: string[], lost: Gift | null): Gift[] {
  const others = waiting.filter(({ key }) => !shown.includes(key) && key !== lost?.key);
  return lost ? [lost, ...others] : others;
}
