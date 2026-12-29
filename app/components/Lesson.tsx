"use client";

import { createContext, useContext, useEffect, useRef } from "react";
import { lessonKey } from "../../lib/story/lessons";
import type { LessonId } from "../../lib/types";
import type { Lessons } from "../hooks/useLessons";
import { useSeen } from "../hooks/useSeen";
import { saveSeen } from "../lib/storySeen";
import { InlineNotice } from "./InlineNotice";

/** Set by the pages that teach. Without it, as in the tutorial, there are no lessons. */
export const LessonsContext = createContext<Lessons | null>(null);

/**
 * Explains one thing, once, next to that thing. The page shows only one at a time, and
 * counts it as seen once it has really been on screen. It never makes a sound.
 */
export function Lesson({
  id,
  text,
  when = true,
  className,
}: {
  id: LessonId;
  text: string;
  /** False while something else covers this place, or has the word. */
  when?: boolean;
  className?: string;
}) {
  const lessons = useContext(LessonsContext);
  const dispatch = lessons?.dispatch;

  useEffect(() => {
    if (!dispatch || !when) return;
    dispatch({ type: "ask", id });
    return () => dispatch({ type: "leave", id });
  }, [dispatch, id, when]);

  if (!lessons || !when || lessons.showing !== id) return null;
  return (
    <Notice
      text={text}
      className={className}
      onSeen={() => {
        // It can come back from under another lesson.
        if (!lessons.waiting.includes(id)) return;
        lessons.dispatch({ type: "shown", id });
        saveSeen([lessonKey(id)]);
      }}
      onDismiss={() => lessons.dispatch({ type: "dismiss", id })}
    />
  );
}

function Notice({
  text,
  className = "",
  onSeen,
  onDismiss,
}: {
  text: string;
  className?: string;
  onSeen: () => void;
  onDismiss: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useSeen(ref);
  const onSeenRef = useRef(onSeen);
  onSeenRef.current = onSeen;
  useEffect(() => {
    if (seen) onSeenRef.current();
  }, [seen]);

  return (
    <div ref={ref} className={`animate-reveal-fade text-left ${className}`}>
      <InlineNotice
        message={text}
        actionLabel="Dismiss"
        onAction={() => {
          // The button leaves with the notice.
          ref.current?.closest<HTMLElement>("[tabindex]")?.focus({ preventScroll: true });
          onDismiss();
        }}
      />
    </div>
  );
}
