"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { restoreFocus } from "../lib/returnFocus";

/** A button that opens the equip popup, and gets focus back when it closes. */
export function useEquipPopup(disabled: boolean) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const owesFocusRef = useRef(false);

  const toggle = useCallback(() => setOpen((v) => !v), []);
  const close = useCallback(() => setOpen(false), []);

  // The popup's buttons leave with it, which drops focus to the page.
  useEffect(() => {
    if (open) {
      owesFocusRef.current = true;
      return;
    }
    const trigger = triggerRef.current;
    if (!owesFocusRef.current || !trigger) return;
    if (document.activeElement === document.body) {
      restoreFocus(trigger, trigger.closest<HTMLElement>('[role="dialog"]'), document);
    }
    // A disabled trigger is owed until it's enabled, if nothing else has focus by then.
    owesFocusRef.current = disabled;
  }, [open, disabled]);

  return { open, toggle, close, triggerRef };
}
