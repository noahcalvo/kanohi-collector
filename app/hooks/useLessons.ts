"use client";

import { useMemo, useReducer, type Dispatch } from "react";
import type { LessonId } from "../../lib/types";
import { NO_LESSONS_YET, lessonShowing, nextLessons, type LessonsAction } from "../lib/lessons";

export interface Lessons {
  /** The ones that haven't been on screen, here or on an earlier visit. */
  waiting: LessonId[];
  /** Never more than one at a time. */
  showing: LessonId | null;
  dispatch: Dispatch<LessonsAction>;
}

/** The lessons of a page. `lessons` are the ones the player hasn't seen, as last fetched. */
export function useLessons(lessons: LessonId[]): Lessons {
  const [state, dispatch] = useReducer(nextLessons, NO_LESSONS_YET);
  return useMemo(
    () => ({
      waiting: lessons.filter((id) => !state.shown.includes(id) && !state.over.includes(id)),
      showing: lessonShowing(state, lessons),
      dispatch,
    }),
    [lessons, state],
  );
}
