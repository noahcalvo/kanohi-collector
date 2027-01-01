"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { restoreFocus } from "../lib/returnFocus";

/**
 * A button that opens something, and gets focus back when that closes. If another button
 * opened it, `show` can be given that one: focus goes there instead, while it's still around.
 * `fallbackRef` gets focus if both are gone.
 */
export function usePopup(fallbackRef?: RefObject<HTMLElement>) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const wasOpenRef = useRef(false);
  const openerRef = useRef<HTMLElement | null>(null);

  const show = useCallback((opener?: unknown) => {
    openerRef.current = opener instanceof HTMLElement ? opener : null;
    setOpen(true);
  }, []);
  const close = useCallback(() => setOpen(false), []);

  // What was opened takes the focused button with it, which drops focus to the page.
  useEffect(() => {
    const trigger = triggerRef.current;
    if (!open && wasOpenRef.current && document.activeElement === document.body) {
      const opener = openerRef.current;
      const behind = trigger?.closest<HTMLElement>('[role="dialog"]') ?? fallbackRef?.current;
      restoreFocus(opener ?? trigger, opener ? trigger ?? behind : behind, document);
    }
    wasOpenRef.current = open;
  }, [open, fallbackRef]);

  return { open, show, close, triggerRef };
}
