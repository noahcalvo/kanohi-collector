"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { restoreFocus } from "../lib/returnFocus";

/** A button that opens something, and gets focus back when that closes. */
export function usePopup() {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const wasOpenRef = useRef(false);

  const show = useCallback(() => setOpen(true), []);
  const close = useCallback(() => setOpen(false), []);

  // What was opened takes the focused button with it, which drops focus to the page.
  useEffect(() => {
    const trigger = triggerRef.current;
    if (!open && wasOpenRef.current && trigger && document.activeElement === document.body) {
      restoreFocus(trigger, trigger.closest<HTMLElement>('[role="dialog"]'), document);
    }
    wasOpenRef.current = open;
  }, [open]);

  return { open, show, close, triggerRef };
}
