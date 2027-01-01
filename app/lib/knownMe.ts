import { isCharacter } from "../../lib/company/cast";
import { readSet } from "../../lib/company/sets";
import { regionOf } from "../../lib/exploration/regions";
import { friendPackId } from "../../lib/friends/packs";
import { isReadable } from "../../lib/story/chronicle";
import { MOMENTS, giftOf } from "../../lib/story/entries";
import { LESSONS } from "../../lib/story/lessons";
import { SHRINE } from "../../lib/story/shrine";
import type { MePayload, Scene } from "../../lib/types";

type Told = Partial<
  Pick<
    MePayload,
    "company" | "scenes" | "chronicle" | "gifts" | "friend_packs" | "lessons" | "exploration" | "saved_sets"
  >
>;

// Every kind of scene. One added to the type and not here fails to compile.
const SCENE_KINDS: Record<Scene["kind"], true> = {
  gathering: true,
  arrival: true,
  ally: true,
  "full-power": true,
  ferry: true,
  shrine: true,
  memory: true,
  sound: true,
};

/**
 * The player's data without what this version doesn't know. A page left open hears
 * from a newer server, which can send characters and moments it has nothing for.
 */
export function knownMe<T extends Told>(me: T): T {
  // A field an older server left out stays out.
  return {
    ...me,
    ...(me.company && { company: me.company.filter((m) => isCharacter(m.character)) }),
    ...(me.scenes && { scenes: knownScenes(me.scenes) }),
    ...(me.chronicle && { chronicle: me.chronicle.filter(({ key }) => isReadable(key)) }),
    ...(me.gifts && {
      gifts: { ...me.gifts, waiting: me.gifts.waiting.filter((g) => giftOf(g.key) === g.kind) },
    }),
    // Nothing is lost: it waits until the page is loaded again.
    ...(me.friend_packs && {
      friend_packs: {
        ...me.friend_packs,
        waiting: me.friend_packs.waiting.filter((g) => friendPackId(g.key) && g.kind === "pack"),
      },
    }),
    ...(me.exploration && {
      exploration: { ...me.exploration, region: regionOf(me.exploration.region)?.key ?? null },
    }),
    ...(me.lessons && { lessons: me.lessons.filter((id) => LESSONS.includes(id)) }),
    ...(me.saved_sets && { saved_sets: me.saved_sets.map(readSet) }),
  };
}

/** The shrine has a scene, but isn't one of the moments the Chronicle and the crab know. */
const isShown = (key: string) => key === SHRINE || MOMENTS.some((m) => m.key === key);

/** A scene keeps who and what it can still show, and is dropped if that's nothing. */
function knownScenes(scenes: Scene[]): Scene[] {
  return scenes.reduce<Scene[]>((list, scene) => {
    if (!SCENE_KINDS.hasOwnProperty(scene.kind)) return list;
    const characters = scene.characters.filter(isCharacter);
    const keys = scene.keys.filter(isShown);
    const lost = keys.length === 0 || (scene.characters.length > 0 && characters.length === 0);
    return lost ? list : [...list, { ...scene, keys, characters }];
  }, []);
}
