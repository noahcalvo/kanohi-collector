"use client";

import { useEffect, type RefObject } from "react";
import { isTabbable, trapTarget } from "../lib/focusTrap";

const TABBABLE =
  "a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex='-1'])";

// A dialog can open another. Only the last one opened holds focus.
const traps: RefObject<HTMLElement>[] = [];

/** While `active`, Tab and Shift+Tab stay inside `ref`. Focusing and returning focus are the caller's. */
export function useFocusTrap(ref: RefObject<HTMLElement>, active: boolean) {
  useEffect(() => {
    if (!active) return;
    traps.push(ref);

    const onKeyDown = (e: KeyboardEvent) => {
      const container = ref.current;
      if (e.key !== "Tab" || !container || traps[traps.length - 1] !== ref) return;
      const controls = Array.from(container.querySelectorAll<HTMLElement>(TABBABLE)).filter((el) =>
        isTabbable(el, getComputedStyle(el).visibility),
      );
      // With every control disabled there is nowhere to go.
      if (controls.length === 0) {
        e.preventDefault();
        return;
      }
      const index = controls.indexOf(document.activeElement as HTMLElement);
      const target = trapTarget(index, controls.length, e.shiftKey);
      if (target === null) return;
      e.preventDefault();
      controls[target].focus();
    };

    document.addEventListener("keydown", onKeyDown);
    return () => {
      traps.splice(traps.indexOf(ref), 1);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [ref, active]);
}
