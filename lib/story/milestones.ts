import { CAST } from "../company/cast";
import type { OwnedMask, Rarity, StoryEntry } from "../types";

export const SOUND = "sound";
export const ACCOUNT = "account";
export const FIRST_LEVEL = "first-level";
/** Saved for both sides, whoever entered the code. See lib/friends/service.ts. */
export const FIRST_FRIEND = "first-friend";

/** One stable key per pair. Location names and color labels are display details. */
export const ALLIES = CAST.filter((c) => c.kind === "toa").map((toa) => {
  const turaga = CAST.find((c) => c.kind === "turaga" && c.region === toa.region)!;
  const region = toa.region!;
  return {
    key: `ally:${toa.id}`,
    region,
    title: `Ally of the ${region.replace("-Wahi", "-Matoran")}`,
    toa,
    turaga,
  };
});

export type Allies = (typeof ALLIES)[number];

export function allyFor(key: string): Allies | undefined {
  return ALLIES.find((pair) => pair.key === key);
}

/** These gifts follow their own scene and don't count as visits from the crab. */
export function isSceneGift(key: string): boolean {
  return key === SOUND || Boolean(allyFor(key));
}

export function crabPacksOpened(entries: StoryEntry[]): number {
  return entries.filter(({ key, gift_opened_at }) => gift_opened_at !== null && !isSceneGift(key))
    .length;
}

/** A Toa wears Rares, and a Turaga Commons. */
export function allyColor({ toa, turaga }: Allies, rarity: Rarity): string | null {
  if (rarity === "MYTHIC") return null;
  return (rarity === "RARE" ? toa : turaga).color;
}

/** Count arrivals, including both in the same pack, using the usual color rules. */
export function milestones(masks: OwnedMask[], reached: string[], hasAccount: boolean): string[] {
  const pairs = ALLIES.filter(({ toa, turaga }) =>
    [toa, turaga].every(({ id }) => reached.includes(`joined:${id}`)),
  );
  return [
    ...pairs.map(({ key }) => key),
    ...(masks.some((m) => m.owned_count > 0 && m.level > 1) ? [FIRST_LEVEL] : []),
    ...(hasAccount ? [ACCOUNT] : []),
  ];
}
