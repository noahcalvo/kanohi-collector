import type { Gift, Scene } from "../../lib/types";
import { afterFailedOpen } from "./packRequest";

/**
 * The crab's packs, next one first. `shown` are the ones opened here, which the page's
 * data may still list. Those whose answer was `lost` come back first, even if the server
 * already counts them as opened: asking again gives the same masks.
 */
export function crabPacks(waiting: Gift[], shown: string[], lost: Gift[]): Gift[] {
  const isLost = (key: string) => lost.some((gift) => gift.key === key);
  return [...lost, ...waiting.filter(({ key }) => !shown.includes(key) && !isLost(key))];
}

/** The packs whose answer was lost, after opening `gift` failed. */
export function afterLostGift(lost: Gift[], gift: Gift, err: unknown): Gift[] {
  const others = lost.filter(({ key }) => key !== gift.key);
  const kept = others.length < lost.length ? { id: gift.key, lost: true } : null;
  return afterFailedOpen(kept, gift.key, err)?.lost ? [...others, gift] : others;
}

/** The pack that comes straight after an ally's scene, unless it was opened before. */
export function allyGift(scene: Scene | null, packs: Gift[]): Gift | null {
  if (scene?.kind !== "ally") return null;
  return packs.find(({ key }) => scene.keys.includes(key)) ?? null;
}

/**
 * How many packs the crab has given, though the last fetch may not know them all. A
 * region's pack comes from its Toa, so the crab still gets to introduce itself after one.
 */
export function crabVisits(fetched: { waiting: Gift[]; opened: number }, left: Gift[]): number {
  const crabs = (gifts: Gift[]) => gifts.filter(({ kind }) => kind !== "region").length;
  return fetched.opened + crabs(fetched.waiting) - crabs(left);
}
