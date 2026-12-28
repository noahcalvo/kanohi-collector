"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { isInteractiveTarget } from "../lib/interactiveTarget";

export function ArtCard({
  label,
  badge,
  popover,
  holdClosed = false,
  children,
}: {
  /** Accessible name of the focusable card. */
  label: string;
  badge?: ReactNode;
  popover: ReactNode;
  /** Keeps the panel closed, so it can't cover something happening on the card. */
  holdClosed?: boolean;
  children: ReactNode;
}) {
  const cardRef = useRef<HTMLDivElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const [suppressPopover, setSuppressPopover] = useState(false);
  const [touchMode, setTouchMode] = useState(false);
  const [touchPopoverOpen, setTouchPopoverOpen] = useState(false);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const touchMovedRef = useRef(false);
  // A tap just opened the panel; the click it is about to send must go nowhere.
  const swallowClickRef = useRef(false);

  const isSuppressedTarget = useCallback((target: EventTarget | null) => {
    const targetNode = target instanceof Node ? target : null;
    // If the pointer/focus is inside the popover content, keep the popover usable.
    // (Buttons/inputs inside the popover are part of its UI.)
    if (targetNode && popoverRef.current?.contains(targetNode)) return false;

    if (!(target instanceof Element)) return false;
    return (
      Boolean(target.closest('[data-popover-suppress="true"]')) ||
      isInteractiveTarget(target)
    );
  }, []);

  const updateSuppressionFromTarget = useCallback(
    (target: EventTarget | null) => {
      setSuppressPopover(isSuppressedTarget(target));
    },
    [isSuppressedTarget],
  );

  const handleFocusCapture = useCallback(
    (e: React.FocusEvent) => {
      // Keyboard focus leaves touch mode, so that focus opens the panel again.
      if (e.target.matches(":focus-visible")) {
        setTouchMode(false);
        setTouchPopoverOpen(false);
      }
      updateSuppressionFromTarget(e.target);
    },
    [updateSuppressionFromTarget],
  );

  const handleClickCapture = useCallback((e: React.MouseEvent) => {
    const swallow = swallowClickRef.current;
    swallowClickRef.current = false;
    // A click made by the keyboard has no click count.
    if (!swallow || e.detail === 0) return;
    e.preventDefault();
    e.stopPropagation();
  }, []);

  const handleBlurCapture = useCallback(() => {
    // Wait for focus to settle, then re-check where it landed.
    queueMicrotask(() => {
      const active = document.activeElement;
      updateSuppressionFromTarget(active);
    });
  }, [updateSuppressionFromTarget]);

  const handlePointerDown = useCallback(
    (e: React.PointerEvent) => {
      swallowClickRef.current = false;
      // Update suppression immediately (important for mouse clicks, not just hover).
      updateSuppressionFromTarget(e.target);

      if (e.pointerType !== "touch") return;
      setTouchMode(true);
      touchStartRef.current = { x: e.clientX, y: e.clientY };
      touchMovedRef.current = false;
    },
    [updateSuppressionFromTarget],
  );

  const handlePointerMove = useCallback((e: React.PointerEvent) => {
    if (e.pointerType !== "touch") return;
    const start = touchStartRef.current;
    if (!start) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (Math.hypot(dx, dy) > 8) {
      touchMovedRef.current = true;
    }
  }, []);

  const handlePointerCancel = useCallback(() => {
    touchStartRef.current = null;
    touchMovedRef.current = false;
  }, []);

  const handlePointerUp = useCallback(
    (e: React.PointerEvent) => {
      if (e.pointerType !== "touch") return;
      const moved = touchMovedRef.current;
      touchStartRef.current = null;
      touchMovedRef.current = false;
      if (moved) return;

      // Don't toggle when interacting with controls or inside the popover.
      if (isSuppressedTarget(e.target)) return;
      const targetNode = e.target instanceof Node ? e.target : null;
      if (targetNode && popoverRef.current?.contains(targetNode)) return;

      // The panel takes pointer events before the tap's click is dispatched, so
      // that click could land on a link or swatch that appeared under the finger.
      swallowClickRef.current = !touchPopoverOpen;
      setTouchPopoverOpen(!touchPopoverOpen);
    },
    [isSuppressedTarget, touchPopoverOpen],
  );

  useEffect(() => {
    if (!touchMode || !touchPopoverOpen) return;

    const onDocPointerDown = (event: PointerEvent) => {
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (cardRef.current?.contains(target)) return;
      setTouchPopoverOpen(false);
    };

    document.addEventListener("pointerdown", onDocPointerDown, {
      capture: true,
    });
    return () => {
      document.removeEventListener("pointerdown", onDocPointerDown, {
        capture: true,
      } as any);
    };
  }, [touchMode, touchPopoverOpen]);

  useEffect(() => {
    if (suppressPopover && touchPopoverOpen) setTouchPopoverOpen(false);
  }, [suppressPopover, touchPopoverOpen]);

  // The pointer may still be resting on the card. Wait for it to move, or the panel
  // would open by itself the moment it's allowed to.
  useEffect(() => {
    if (!holdClosed) return;
    return () => setSuppressPopover(true);
  }, [holdClosed]);

  return (
    <div
      ref={cardRef}
      className="relative h-full z-0 hover:z-popover focus-within:z-popover transition-all duration-500 ease-out"
    >
      <div
        tabIndex={0}
        role="group"
        aria-label={label}
        onMouseMove={(e) => updateSuppressionFromTarget(e.target)}
        // Stays hidden while a control in the card keeps focus.
        onMouseLeave={() => {
          const active = document.activeElement;
          updateSuppressionFromTarget(cardRef.current?.contains(active) ? active : null);
        }}
        onFocusCapture={handleFocusCapture}
        onBlurCapture={handleBlurCapture}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        onClickCapture={handleClickCapture}
        style={touchMode ? { touchAction: "pan-x pan-y" } : undefined}
        className={
          "group relative h-full z-0 hover:z-popover rounded-3xl p-5 bg-white/60 shadow-soft transition-all duration-300 ease-out hover:shadow-float hover:-translate-y-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300/60" +
          (touchMode
            ? ""
            : " focus-within:z-popover focus-within:shadow-float focus-within:-translate-y-0.5")
        }
      >
        {badge}
        {children}

        <div
          ref={popoverRef}
          className={(() => {
            const base =
              "absolute top-0 left-0 right-0 opacity-0 pointer-events-none transition-all duration-200 ease-out z-popover rounded-t-3xl overflow-hidden flex justify-center h-56 md:h-[240px] overflow-y-auto bg-white/90 rounded-3xl backdrop-blur-sm";

            const open = touchMode
              ? touchPopoverOpen
                ? " opacity-100 pointer-events-auto"
                : ""
              : " group-hover:opacity-100 group-hover:pointer-events-auto group-focus-within:opacity-100 group-focus-within:pointer-events-auto";

            const suppressed = suppressPopover || holdClosed
              ? " !opacity-0 !pointer-events-none"
              : "";

            return base + open + suppressed;
          })()}
        >
          {/* Auto margins centre short content and keep tall content scrollable. */}
          <div className="my-auto w-full flex items-center justify-center">
            {popover}
          </div>
        </div>
      </div>
    </div>
  );
}
