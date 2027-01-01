"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { restoreFocus } from "../lib/returnFocus";

/**
 * A button that opens something, and gets focus back when that closes. If another button
 * opened it, `show` can be given that one: focus goes there instead, while it's still around.
 */
export function usePopup() {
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
    if (!open && wasOpenRef.current && trigger && document.activeElement === document.body) {
      const opener = openerRef.current;
      const behind = trigger.closest<HTMLElement>('[role="dialog"]');
      restoreFocus(opener ?? trigger, opener ? trigger : behind, document);
    }
    wasOpenRef.current = open;
  }, [open]);

  return { open, show, close, triggerRef };
}
