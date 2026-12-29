"use client";

import { useEffect, useRef } from "react";
import { playedBy, startPace, waitFor } from "../lib/pace";
import { typedBy } from "../lib/typing";

/**
 * Says how many of these moments have passed, whenever another one does. They're in
 * milliseconds and count from when the list was given, so keep the same list for as long as it
 * plays. Null plays nothing. Turning `fast` on speeds up what's left and skips none of it.
 */
export function useMoments(
  moments: readonly number[] | null,
  fast: boolean,
  onPassed: (count: number) => void,
) {
  const played = useRef(0);
  const onPassedRef = useRef(onPassed);
  onPassedRef.current = onPassed;

  // Before the clock below starts.
  useEffect(() => {
    played.current = 0;
  }, [moments]);

  useEffect(() => {
    if (!moments) return;
    const pace = startPace(performance.now(), fast, played.current);
    let timer: ReturnType<typeof setTimeout>;
    // By the clock and not by counting, so a tab that was hidden catches up.
    const wait = (count: number) => {
      if (count === moments.length) return;
      timer = setTimeout(step, waitFor(pace, performance.now(), moments[count]));
    };
    const step = () => {
      const count = typedBy(moments, playedBy(pace, performance.now()));
      if (count > 0) onPassedRef.current(count);
      wait(count);
    };
    wait(typedBy(moments, played.current));
    return () => {
      clearTimeout(timer);
      played.current = playedBy(pace, performance.now());
    };
  }, [fast, moments]);
}
