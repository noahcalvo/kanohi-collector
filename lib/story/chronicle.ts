import { unmet, type CompanyView } from "../company/choices";
import type { Gift, GiftKind, StoryEntry, WrittenEntry } from "../types";
import { ENTRIES, MOMENTS, isReached, type Entry, type Progress, type StoryMask } from "./entries";
import { isMemory } from "./memories";
import { ACCOUNT, FIRST_FRIEND, FIRST_LEVEL, SOUND } from "./milestones";
import { pendingScenes } from "./scenes";

/** Something close enough to look forward to. */
export interface Goal {
  key: string;
  gift: GiftKind | null;
  progress: Progress;
}

const MOST_GOALS = 3;

type Moment = Pick<Entry, "key" | "gift">;

// Gold and the light have no words yet. Their moments are saved, and shown once step 3 ships.
const isTold = ({ key }: Moment) =>
  ![ACCOUNT, FIRST_FRIEND, FIRST_LEVEL, SOUND, "light"].includes(key) &&
  !key.startsWith("golden:");

/** A moment this version has words for. */
export function isReadable(key: string): boolean {
  return MOMENTS.some((moment) => moment.key === key && isTold(moment));
}

/** What the player may read, newest first. Nothing that a scene still has to show them. */
export function writtenEntries(entries: StoryEntry[]): WrittenEntry[] {
  const scenes = pendingScenes(entries);
  const untold = [
    ...scenes.reduce<string[]>((keys, scene) => [...keys, ...scene.keys], []),
    // Someone found long ago can have full power before the player has met them.
    ...unmet(scenes).map((id) => `full:${id}`),
    // Only one memory has a scene at a time, and the others wait just as unread.
    ...entries.filter(({ key, seen_at }) => isMemory(key) && !seen_at).map(({ key }) => key),
  ];
  return saved(entries)
    .filter(({ entry }) => isTold(entry) && !untold.includes(entry.key))
    .sort((a, b) => time(b.moment) - time(a.moment))
    .map(({ entry: { key }, moment: { reached_at } }) => ({
      key,
      reached_at: reached_at && reached_at.toISOString(),
    }));
}

/** The packs the crab still has for a player, the ones that have waited longest first. */
export function waitingGifts(entries: StoryEntry[]): Gift[] {
  return saved(entries)
    .filter(({ moment }) => moment.gift_opened_at === null)
    .sort((a, b) => time(a.moment) - time(b.moment))
    .reduce<Gift[]>(
      (gifts, { entry: { key, gift } }) => (gift ? [...gifts, { key, kind: gift }] : gifts),
      [],
    );
}

/** The closest moment of each chapter, and never more than three. */
export function nextGoals({ company, masks, unmet: strangers }: CompanyView<StoryMask>): Goal[] {
  const owns = (id: string) => masks.some((m) => m.mask_id === id && m.owned_count > 0);
  const knows = (id: string) =>
    company.some(({ character }) => character === id && !strangers.includes(character));
  const mayHint = (entry: Entry) => {
    const id = entry.key.split(":")[1];
    switch (entry.chapter) {
      case "arrivals":
        return false;
      case "favor":
        return isTold(entry) && knows(id);
      case "discoveries":
        return true;
      default:
        return owns(id);
    }
  };

  return ENTRIES.filter(mayHint)
    .map(({ key, chapter, gift, progress }) => ({ key, chapter, gift, progress: progress(masks) }))
    .filter(({ progress }) => !isReached(progress))
    .sort((a, b) => share(b.progress) - share(a.progress))
    .filter(({ chapter }, i, all) => all.findIndex((goal) => goal.chapter === chapter) === i)
    .slice(0, MOST_GOALS)
    .map(({ key, gift, progress }) => ({ key, gift, progress }));
}

/** The entries by the player's own days. Those from before the story are last, without a day. */
export function chronicleDays(
  written: WrittenEntry[],
  timeZone: string,
): { day: string | null; keys: string[] }[] {
  const format = new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone });
  return written.reduce<{ day: string | null; keys: string[] }[]>((days, { key, reached_at }) => {
    const day = reached_at && format.format(new Date(reached_at));
    const last = days[days.length - 1];
    return last && last.day === day
      ? [...days.slice(0, -1), { day, keys: [...last.keys, key] }]
      : [...days, { day, keys: [key] }];
  }, []);
}

/**
 * The saved moments that this version knows, in the story's order. The same
 * database can hold others, written by a newer version.
 */
function saved(entries: StoryEntry[]): { entry: Moment; moment: StoryEntry }[] {
  return MOMENTS.reduce<{ entry: Moment; moment: StoryEntry }[]>((list, entry) => {
    const moment = entries.find(({ key }) => key === entry.key);
    return moment ? [...list, { entry, moment }] : list;
  }, []);
}

/** Undated moments are the oldest. */
function time({ reached_at }: StoryEntry): number {
  return reached_at ? reached_at.getTime() : 0;
}

function share({ have, need }: Progress): number {
  return have / need;
}
