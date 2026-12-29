"use client";

import { useRef, useState } from "react";

/** Follows one finger, or the mouse, from where it went down. */
export function useDrag({
  enabled,
  onStart,
  onMove,
  onEnd,
}: {
  enabled: boolean;
  onStart: () => void;
  onMove: (dx: number, dy: number) => void;
  onEnd: () => void;
}) {
  const [held, setHeld] = useState(false);
  const grab = useRef<{ id: number; x: number; y: number } | null>(null);

  const end = (e: React.PointerEvent) => {
    if (grab.current?.id !== e.pointerId) return;
    grab.current = null;
    setHeld(false);
    if (enabled) onEnd();
  };

  return {
    held: held && enabled,
    handlers: {
      onPointerDown: (e: React.PointerEvent) => {
        if (!enabled || grab.current || e.button !== 0) return;
        grab.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
        e.currentTarget.setPointerCapture(e.pointerId);
        setHeld(true);
        onStart();
      },
      onPointerMove: (e: React.PointerEvent) => {
        if (!enabled || grab.current?.id !== e.pointerId) return;
        onMove(e.clientX - grab.current.x, e.clientY - grab.current.y);
      },
      onPointerUp: end,
      onPointerCancel: end,
    },
  };
}
