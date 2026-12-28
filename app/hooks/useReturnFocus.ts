"use client";

import { useEffect, useLayoutEffect, useRef, type RefObject } from "react";
import { restoreFocus } from "../lib/returnFocus";

/**
 * When `open` ends, puts focus back where it was when it began.
 * Call it from a component that is mounted before `open` turns true.
 * `fallbackRef` takes focus if nothing had it, or that element can't take it back.
 */
export function useReturnFocus(open: boolean, fallbackRef?: RefObject<HTMLElement>) {
  const previousRef = useRef<Element | null>(null);

  // Read during the commit, before the browser blurs a newly disabled opener.
  useLayoutEffect(() => {
    if (open) previousRef.current = document.activeElement;
  }, [open]);

  // Restore after the commit, once the opener is enabled again.
  useEffect(() => {
    if (!open) return;
    const fallback = fallbackRef?.current;
    return () => restoreFocus(previousRef.current, fallback, document);
  }, [open, fallbackRef]);
}
