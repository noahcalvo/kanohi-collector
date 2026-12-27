"use client";

import { useEffect, useLayoutEffect, useRef, type RefObject } from "react";

/**
 * When `open` ends, puts focus back where it was when it began.
 * Call it from a component that is mounted before `open` turns true.
 * `fallbackRef` takes focus if that element is gone or disabled by then.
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
    return () => {
      const previous = previousRef.current;
      if (previous instanceof HTMLElement && previous.isConnected) {
        previous.focus({ preventScroll: true });
      }
      if (document.activeElement !== previous) {
        fallback?.focus({ preventScroll: true });
      }
    };
  }, [open, fallbackRef]);
}
