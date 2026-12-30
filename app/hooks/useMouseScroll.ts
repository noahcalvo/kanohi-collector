"use client";

import { useRef, type MouseEvent, type PointerEvent, type RefObject } from "react";
import { restAfterDrag } from "../lib/sideScroll";

/** A mouse has to move this far before a press on something in the row is a drag. */
const DRAG_PX = 5;
/** Longer than a row takes to settle, for browsers that don't say when it has. */
const SETTLED_MS = 700;

/**
 * Lets a mouse drag a row sideways, as few have a wheel for it. Fingers and trackpads
 * scroll it by themselves. What's in the row still takes a click, but not after a drag.
 */
export function useMouseScroll(ref: RefObject<HTMLElement>) {
  const grab = useRef<{ id: number; x: number; from: number; dragging: boolean } | null>(null);
  const dragged = useRef(false);

  const end = (e: PointerEvent) => {
    const row = ref.current;
    const held = grab.current;
    if (!row || held?.id !== e.pointerId) return;
    grab.current = null;
    if (!held.dragging) return;
    // The click comes right after this, if it comes at all.
    setTimeout(() => (dragged.current = false), 0);
    row.style.scrollBehavior = "";
    row.scrollTo({ left: restAfterDrag(held.from, row) });
    // Snapping again any earlier would jump there.
    setTimeout(() => {
      if (!grab.current?.dragging) row.style.scrollSnapType = "";
    }, SETTLED_MS);
  };

  return {
    onPointerDown: (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || e.button !== 0 || !ref.current) return;
      dragged.current = false;
      const { scrollLeft } = ref.current;
      grab.current = { id: e.pointerId, x: e.clientX, from: scrollLeft, dragging: false };
    },
    onPointerMove: (e: PointerEvent) => {
      const row = ref.current;
      const held = grab.current;
      if (!row || held?.id !== e.pointerId) return;
      if (e.buttons === 0) {
        // It was let go outside the row, before it became a drag.
        grab.current = null;
        return;
      }
      const dx = e.clientX - held.x;
      if (!held.dragging) {
        if (Math.abs(dx) < DRAG_PX) return;
        held.dragging = true;
        dragged.current = true;
        row.setPointerCapture(e.pointerId);
        row.style.scrollSnapType = "none";
        row.style.scrollBehavior = "auto";
      }
      row.scrollLeft = held.from - dx;
    },
    onPointerUp: end,
    onPointerCancel: end,
    onClickCapture: (e: MouseEvent) => {
      if (!dragged.current) return;
      e.preventDefault();
      e.stopPropagation();
    },
    // A picture would come along with the mouse instead.
    onDragStart: (e: MouseEvent) => e.preventDefault(),
  };
}
