import { friendPackId } from "../../lib/friends/packs";
import { isSceneGift } from "../../lib/story/milestones";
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

/** The pack that comes straight after a gift scene, unless it was opened before. */
export function sceneGift(scene: Scene | null, packs: Gift[]): Gift | null {
  if (!scene) return null;
  return packs.find(({ key }) => scene.keys.includes(key) && isSceneGift(key)) ?? null;
}

/**
 * How many packs the crab has given, though the last fetch may not know them all. A
 * gift that follows a scene leaves the crab to introduce itself with its first pack.
 */
export function crabVisits(fetched: { waiting: Gift[]; opened: number }, left: Gift[]): number {
  const crabs = (gifts: Gift[]) =>
    gifts.filter(({ key }) => !isSceneGift(key) && !isFriends({ key })).length;
  return fetched.opened + crabs(fetched.waiting) - crabs(left);
}

/** The same for the packs that friends sent. They're no visits of the crab's own. */
export function friendPacksOpened(
  fetched: { waiting: Gift[]; opened: number },
  left: Gift[],
): number {
  return fetched.opened + fetched.waiting.length - left.filter(isFriends).length;
}

/**
 * How many packs can be opened one after another without going back to Home. A friend's
 * always waits for its card, as that's where it says who sent it.
 */
export function packsInARow(packs: Gift[]): number {
  const friends = packs.findIndex(isFriends);
  return friends === -1 ? packs.length : friends;
}

export function isFriends({ key }: Pick<Gift, "key">): boolean {
  return friendPackId(key) !== null;
}
