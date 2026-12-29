"use client";

import { useEffect, useRef } from "react";
import { NOTHING_PLAYED, playMoments } from "../lib/pace";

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
  const soFar = useRef(NOTHING_PLAYED);
  const onPassedRef = useRef(onPassed);
  onPassedRef.current = onPassed;

  // Before the clock below starts.
  useEffect(() => {
    soFar.current = NOTHING_PLAYED;
  }, [moments]);

  useEffect(() => {
    if (!moments) return;
    const stop = playMoments(moments, soFar.current, fast, (count) => onPassedRef.current(count));
    return () => {
      soFar.current = stop();
    };
  }, [fast, moments]);
}
