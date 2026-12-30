"use client";

import { useCallback, useEffect, useRef } from "react";

/**
 * Whether a page has been there for this long. A press before that was meant for the page it
 * took the place of, like the second half of a double click.
 */
export function useSettled(ms: number): () => boolean {
  const openedAt = useRef(0);
  useEffect(() => {
    openedAt.current = performance.now();
  }, []);
  return useCallback(() => performance.now() - openedAt.current >= ms, [ms]);
}
