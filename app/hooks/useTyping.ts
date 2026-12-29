"use client";

import { useEffect, useRef, useState } from "react";
import { typedBy, typingTimes } from "../lib/typing";
import { usePrefersReducedMotion } from "./usePrefersReducedMotion";

/**
 * How many letters of a text show, while it's typed out. All of them when `typing` is false,
 * which is also how a press ends it. With reduced motion they come all at once, after the same pause.
 */
export function useTyping(
  text: string,
  { typing, startMs = 0, onDone }: { typing: boolean; startMs?: number; onDone: () => void },
): number {
  const calm = usePrefersReducedMotion();
  const [typed, setTyped] = useState({ text, count: 0 });
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  useEffect(() => {
    if (!typing) return;
    const times = calm ? [] : typingTimes(text, startMs);
    const began = performance.now();
    let timer: ReturnType<typeof setTimeout>;
    // By the clock and not by counting, so a tab that was hidden catches up.
    const step = () => {
      const passed = performance.now() - began;
      const count = typedBy(times, passed);
      setTyped({ text, count });
      if (count === times.length) onDoneRef.current();
      else timer = setTimeout(step, times[count] - passed);
    };
    timer = setTimeout(step, startMs);
    return () => clearTimeout(timer);
  }, [calm, startMs, text, typing]);

  if (!typing) return text.length;
  return typed.text === text ? typed.count : 0;
}
