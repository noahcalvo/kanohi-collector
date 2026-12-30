import { companionOf } from "../../lib/company/cast";
import type { DrawResultItem, LessonId } from "../../lib/types";

/** Which lessons want to be on this page. The latest to ask is the only one that shows. */
export interface LessonsState {
  asking: LessonId[];
  /** On screen at least once since the page opened. */
  shown: LessonId[];
  over: LessonId[];
}

export type LessonsAction = { type: "ask" | "leave" | "shown" | "dismiss"; id: LessonId };

export const NO_LESSONS_YET: LessonsState = { asking: [], shown: [], over: [] };

const add = (ids: LessonId[], id: LessonId) => [...ids.filter((other) => other !== id), id];

export function nextLessons(state: LessonsState, { type, id }: LessonsAction): LessonsState {
  switch (type) {
    case "ask":
      return { ...state, asking: add(state.asking, id) };
    case "shown":
      return { ...state, shown: add(state.shown, id) };
    case "dismiss":
      return { ...state, over: add(state.over, id) };
    case "leave":
      return {
        ...state,
        asking: state.asking.filter((other) => other !== id),
        // Once is enough. One that never came on screen may try again.
        over: state.shown.includes(id) ? add(state.over, id) : state.over,
      };
  }
}

/** `waiting`: the ones the player hasn't seen, as last fetched. */
export function lessonShowing(
  { asking, shown, over }: LessonsState,
  waiting: readonly LessonId[],
): LessonId | null {
  const open = asking.filter(
    (id) => !over.includes(id) && (waiting.includes(id) || shown.includes(id)),
  );
  return open[open.length - 1] ?? null;
}

/** The one thing a pack can teach, and on which of its cards. */
export function packLesson(
  masks: DrawResultItem[],
  waiting: readonly LessonId[],
): { index: number; id: "colors" | "leveling" } | null {
  // A companion's color teaches nothing: its lessons would be about someone else wearing it.
  const teaches = (m: DrawResultItem) => !companionOf(m.mask_id, m.color);
  // Neither gray nor a Mythic's color brings a friend.
  const colored = masks.findIndex(
    (m) => teaches(m) && m.was_color_new && m.color !== "standard" && m.rarity !== "MYTHIC",
  );
  if (waiting.includes("colors") && colored >= 0) return { index: colored, id: "colors" };
  const again = masks.findIndex((m) => teaches(m) && m.essence_awarded > 0);
  if (waiting.includes("leveling") && again >= 0) return { index: again, id: "leveling" };
  return null;
}
