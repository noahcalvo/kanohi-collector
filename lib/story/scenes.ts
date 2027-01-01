import { CAST } from "../company/cast";
import type { CharacterId, Scene, StoryEntry } from "../types";
import { FERRY } from "./ferry";
import { MEMORIES } from "./memories";
import { ALLIES, SOUND } from "./milestones";
import { SHRINE } from "./shrine";

const has = (entries: StoryEntry[], key: string) => entries.some((entry) => entry.key === key);

/**
 * What still has to be shown, in order. Moments without a date were reached
 * before the story was saved: their friends share one scene, and the rest is
 * only for the Chronicle. The ferry lets everyone else go first. The shrine comes after it,
 * and then a memory, one at a time.
 */
export function pendingScenes(entries: StoryEntry[]): Scene[] {
  const unseen = entries.filter((entry) => entry.seen_at === null);
  const undated = unseen.filter((entry) => entry.reached_at === null);
  const found = CAST.map((c) => c.id).filter((id) => has(undated, `joined:${id}`));
  const first: Scene[] =
    found.length > 1
      ? [{ kind: "gathering", keys: found.map((id) => `joined:${id}`), characters: found }]
      : found.map(arrival);

  const times = unseen
    .reduce<number[]>((list, { reached_at }) => {
      const time = reached_at?.getTime();
      return time === undefined || list.includes(time) ? list : [...list, time];
    }, [])
    .sort((a, b) => a - b);
  const people = times.reduce<Scene[]>((scenes, time) => {
    const reached = unseen.filter((entry) => entry.reached_at?.getTime() === time);
    const friends = (kind: string) =>
      CAST.map((c) => c.id).filter((id) => has(reached, `${kind}:${id}`));
    return [
      ...scenes,
      ...friends("joined").map(arrival),
      ...friends("full").map((id): Scene => ({
        kind: "full-power",
        keys: [`full:${id}`],
        characters: [id],
      })),
    ];
  }, first);
  // Even an undated pair gets its title, after the gathering.
  const allies = ALLIES.filter(({ key }) => has(unseen, key)).map(
    ({ key }): Scene => ({ kind: "ally", keys: [key], characters: [] }),
  );
  const ferry = FERRY.filter((key) => has(unseen, key)).map(
    (key): Scene => ({ kind: "ferry", keys: [key], characters: [] }),
  );
  const shrine: Scene[] = has(unseen, SHRINE)
    ? [{ kind: "shrine", keys: [SHRINE], characters: [] }]
    : [];
  const memories = MEMORIES.filter((key) => has(unseen, key))
    .slice(0, 1)
    .map((key): Scene => ({ kind: "memory", keys: [key], characters: [] }));
  // An opened gift also proves the scene is over if saving Continue failed.
  const sound: Scene[] = unseen.some(({ key, gift_opened_at }) => key === SOUND && !gift_opened_at)
    ? [{ kind: "sound", keys: [SOUND], characters: [] }]
    : [];
  return [...people, ...allies, ...ferry, ...shrine, ...memories, ...sound];
}

function arrival(id: CharacterId): Scene {
  return { kind: "arrival", keys: [`joined:${id}`], characters: [id] };
}
